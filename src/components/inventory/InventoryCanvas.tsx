import type { JSX, CSSProperties, RefObject } from "react";
import { useState, useRef, useMemo, useEffect } from "react";
import { DndContext } from "@dnd-kit/core";
import type { DragEndEvent, Modifier } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { GripVertical, RotateCw, Archive, Loader2, AlertTriangle } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/utils/cn";
import { useLanguage } from "@/hooks/useLanguage";
import type { InventoryCabinetNode, CanvasPosition, CabinetRotation } from "@/types/inventory";
import { cabinetStats } from "@/components/inventory/inventoryUtils";
import type { CabinetStats } from "@/components/inventory/inventoryUtils";

// ── Constants ─────────────────────────────────────────────────────────────────

export const CANVAS_HEIGHT = 420;
const ROTATIONS: CabinetRotation[] = [0, 90, 180, 270];

// No padding — cabinets can reach the canvas walls; visual breathing room comes from canvas margin
const CANVAS_PADDING = 0;
// Small margin between cabinets during auto-placement scan
const PLACEMENT_MARGIN = 4;
// Snap step matches the dot-grid spacing
const SNAP_STEP = 20;
// Conservative canvas width used for the placement scan
const SCAN_CANVAS_W = 900;
// How long the pointer rests on a cabinet before its detail card shows (ms)
const HOVER_CARD_DELAY = 400;
// Approximate width of one ED badge (icon + count + padding) at 9 px
const BADGE_W = 26;

// Distance (px) within which a dragged/resized cabinet edge snaps to a nearby cabinet edge
const EDGE_SNAP_THRESHOLD = 12;

// ── Text-based minimum size ───────────────────────────────────────────────────

export function computeMinDimensions(
  cabinet: InventoryCabinetNode,
  itemLabel: string
): { width: number; height: number } {
  // The card shows the name and one line of "N item" + ED badges; the code and
  // shelf count live in the hover card.
  const stats = cabinetStats(cabinet);
  const itemsText = `${stats.items} ${itemLabel}`;
  const badgesW = (stats.expired > 0 ? BADGE_W : 0) + (stats.expiring > 0 ? BADGE_W : 0);

  let nameW = cabinet.name.length * 6.5;
  let itemsW = itemsText.length * 5.5;

  try {
    const ctx = document.createElement("canvas").getContext("2d");
    if (ctx) {
      ctx.font = "600 11px ui-sans-serif,system-ui,sans-serif";
      nameW = ctx.measureText(cabinet.name).width;
      ctx.font = "500 9px ui-sans-serif,system-ui,sans-serif";
      itemsW = ctx.measureText(itemsText).width;
    }
  } catch {
    // keep character-width fallback above
  }

  // 32 px horizontal padding + 12 px extra buffer; clamp ≥ 60 for buttons
  const minW = Math.max(60, Math.ceil(Math.max(nameW, itemsW + badgesW)) + 44);
  // Icon + name + items line + gaps. Saved layouts taller than this keep their size.
  const minH = 56;

  return { width: minW, height: minH };
}

// ── Placement helpers ─────────────────────────────────────────────────────────

function rectsOverlap(
  a: { posX: number; posY: number; width: number; height: number },
  b: { posX: number; posY: number; width: number; height: number },
  margin: number
): boolean {
  return (
    a.posX < b.posX + b.width + margin &&
    a.posX + a.width + margin > b.posX &&
    a.posY < b.posY + b.height + margin &&
    a.posY + a.height + margin > b.posY
  );
}

// Returns the visual axis-aligned bounding box, accounting for 90/270° rotation swapping W/H.
function getVisualRect(pos: CanvasPosition): { posX: number; posY: number; width: number; height: number } {
  const isSwapped = pos.rotation === 90 || pos.rotation === 270;
  const visW = isSwapped ? pos.height : pos.width;
  const visH = isSwapped ? pos.width : pos.height;
  const cx = pos.posX + pos.width / 2;
  const cy = pos.posY + pos.height / 2;
  return { posX: cx - visW / 2, posY: cy - visH / 2, width: visW, height: visH };
}

// Returns how much to nudge the dragged cabinet so that its nearest edge snaps to a nearby cabinet edge.
// Each axis is snapped independently to the closest matching edge within EDGE_SNAP_THRESHOLD.
function computeSnapOffset(
  uuid: string,
  deltaX: number,
  deltaY: number,
  positions: Record<string, CanvasPosition>
): { x: number; y: number } {
  const prev = positions[uuid];
  if (!prev) return { x: 0, y: 0 };

  const dr = getVisualRect({ ...prev, posX: prev.posX + deltaX, posY: prev.posY + deltaY });
  const dL = dr.posX, dR = dr.posX + dr.width;
  const dT = dr.posY, dB = dr.posY + dr.height;

  let snapX = 0, snapY = 0;
  let minDX = EDGE_SNAP_THRESHOLD + 1, minDY = EDGE_SNAP_THRESHOLD + 1;

  for (const [id, pos] of Object.entries(positions)) {
    if (id === uuid) continue;
    const or = getVisualRect(pos);
    const oL = or.posX, oR = or.posX + or.width;
    const oT = or.posY, oB = or.posY + or.height;

    // X axis — same-edge and adjacent-edge candidates
    for (const [dist, snap] of [
      [Math.abs(dL - oL), oL - dL],
      [Math.abs(dR - oR), oR - dR],
      [Math.abs(dR - oL), oL - dR],
      [Math.abs(dL - oR), oR - dL],
    ] as [number, number][]) {
      if (dist < minDX) { minDX = dist; snapX = snap; }
    }

    // Y axis — same-edge and adjacent-edge candidates
    for (const [dist, snap] of [
      [Math.abs(dT - oT), oT - dT],
      [Math.abs(dB - oB), oB - dB],
      [Math.abs(dB - oT), oT - dB],
      [Math.abs(dT - oB), oB - dT],
    ] as [number, number][]) {
      if (dist < minDY) { minDY = dist; snapY = snap; }
    }
  }

  return {
    x: minDX <= EDGE_SNAP_THRESHOLD ? snapX : 0,
    y: minDY <= EDGE_SNAP_THRESHOLD ? snapY : 0,
  };
}

// Returns size adjustments so the cabinet's right/bottom edge snaps to a nearby cabinet edge during resize.
function computeResizeSnapOffset(
  position: CanvasPosition,
  candidateW: number,
  candidateH: number,
  otherPositions: CanvasPosition[]
): { dw: number; dh: number } {
  const myRect = getVisualRect({ ...position, width: candidateW, height: candidateH });
  const myRight  = myRect.posX + myRect.width;
  const myBottom = myRect.posY + myRect.height;

  let snapDw = 0, snapDh = 0;
  let minRight = EDGE_SNAP_THRESHOLD + 1, minBottom = EDGE_SNAP_THRESHOLD + 1;

  for (const op of otherPositions) {
    const or = getVisualRect(op);
    const oL = or.posX, oR = or.posX + or.width;
    const oT = or.posY, oB = or.posY + or.height;

    for (const [dist, snap] of [
      [Math.abs(myRight - oL), oL - myRight],
      [Math.abs(myRight - oR), oR - myRight],
    ] as [number, number][]) {
      if (dist < minRight) { minRight = dist; snapDw = snap; }
    }

    for (const [dist, snap] of [
      [Math.abs(myBottom - oT), oT - myBottom],
      [Math.abs(myBottom - oB), oB - myBottom],
    ] as [number, number][]) {
      if (dist < minBottom) { minBottom = dist; snapDh = snap; }
    }
  }

  return {
    dw: minRight  <= EDGE_SNAP_THRESHOLD ? snapDw : 0,
    dh: minBottom <= EDGE_SNAP_THRESHOLD ? snapDh : 0,
  };
}

function findFreeSpot(
  width: number,
  height: number,
  occupied: Array<{ posX: number; posY: number; width: number; height: number }>
): { posX: number; posY: number } {
  for (let y = PLACEMENT_MARGIN; y + height <= CANVAS_HEIGHT - PLACEMENT_MARGIN; y += SNAP_STEP) {
    for (let x = PLACEMENT_MARGIN; x + width <= SCAN_CANVAS_W; x += SNAP_STEP) {
      const candidate = { posX: x, posY: y, width, height };
      if (!occupied.some((o) => rectsOverlap(candidate, o, PLACEMENT_MARGIN))) {
        return { posX: x, posY: y };
      }
    }
  }
  // Fallback: stack below everything placed so far
  const maxBottom = occupied.reduce((m, o) => Math.max(m, o.posY + o.height), 0);
  return { posX: PLACEMENT_MARGIN, posY: maxBottom + PLACEMENT_MARGIN };
}

// ── Rotation clamp ────────────────────────────────────────────────────────────

function clampAfterRotate(
  posX: number,
  posY: number,
  width: number,
  height: number,
  rotation: CabinetRotation,
  canvasW: number,
  canvasH: number,
  pad: number = CANVAS_PADDING
): { posX: number; posY: number } {
  // transformOrigin:center — for 90/270 the visual W/H swap
  const isSwapped = rotation === 90 || rotation === 270;
  const visW = isSwapped ? height : width;
  const visH = isSwapped ? width : height;
  const cx = Math.max(visW / 2 + pad, Math.min(canvasW - visW / 2 - pad, posX + width / 2));
  const cy = Math.max(visH / 2 + pad, Math.min(canvasH - visH / 2 - pad, posY + height / 2));
  return { posX: Math.round(cx - width / 2), posY: Math.round(cy - height / 2) };
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface DraggableCabinetProps {
  cabinet: InventoryCabinetNode;
  position: CanvasPosition;
  isSelected: boolean;
  /** null = no search running; true/false = matches the search or not. */
  isMatch: boolean | null;
  editMode: boolean;
  canvasRef: RefObject<HTMLDivElement | null>;
  onCabinetClick: (cabinet: InventoryCabinetNode) => void;
  onRotateRequest: (
    uuid: string,
    rotation: CabinetRotation,
    pos: { posX: number; posY: number }
  ) => void;
  onResizeEnd: (uuid: string, width: number, height: number) => void;
  otherPositions: CanvasPosition[];
}

interface Props {
  cabinets: InventoryCabinetNode[];
  localPositions: Record<string, CanvasPosition>;
  selectedCabinetUuid: string | null;
  /** Cabinets holding the searched medicine; null when no search is running. */
  matchedCabinetUuids: Set<string> | null;
  editMode: boolean;
  isLoading: boolean;
  onCabinetClick: (cabinet: InventoryCabinetNode) => void;
  onPositionChange: (uuid: string, pos: { posX: number; posY: number }) => void;
  onRotate: (
    uuid: string,
    rotation: CabinetRotation,
    pos: { posX: number; posY: number }
  ) => void;
  onSizeChange: (uuid: string, width: number, height: number) => void;
}

// ── Draggable cabinet card ────────────────────────────────────────────────────

function DraggableCabinet({
  cabinet,
  position,
  isSelected,
  isMatch,
  editMode,
  canvasRef,
  onCabinetClick,
  onRotateRequest,
  onResizeEnd,
  otherPositions,
}: DraggableCabinetProps): JSX.Element {
  const { t } = useLanguage();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: cabinet.uuid,
    disabled: !editMode,
  });
  const stats = useMemo(() => cabinetStats(cabinet), [cabinet]);

  // Compute per-cabinet minimum once; recompute only when text content changes
  const minDims = useMemo(
    () => computeMinDimensions(cabinet, t.inventoryItemCount),
    [cabinet, t.inventoryItemCount]
  );

  // Detail card on hover (not while moving or resizing).
  const [hoverOpen, setHoverOpen] = useState(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
  }, []);

  function closeHoverCard(): void {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = null;
    setHoverOpen(false);
  }

  function handlePointerEnter(e: React.PointerEvent): void {
    // Touch has no hover; a tap opens the cabinet panel instead.
    if (e.pointerType !== "mouse" || resizeStartRef.current) return;
    closeHoverCard();
    hoverTimerRef.current = setTimeout(() => setHoverOpen(true), HOVER_CARD_DELAY);
  }

  // Live resize delta — reset on pointer-up
  const [resizeDelta, setResizeDelta] = useState({ dw: 0, dh: 0 });
  const [isBlocked, setIsBlocked] = useState(false);
  const resizeStartRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);

  const effectiveW = Math.max(minDims.width, position.width + resizeDelta.dw);
  const effectiveH = Math.max(minDims.height, position.height + resizeDelta.dh);

  // dnd-kit modifier already applies snap to the transform — use it directly
  const dragTranslate = transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : "";
  const rotateDeg = `rotate(${position.rotation}deg)`;

  const style: CSSProperties = {
    position: "absolute",
    left: position.posX,
    top: position.posY,
    width: effectiveW,
    height: effectiveH,
    transform: `${dragTranslate} ${rotateDeg}`.trim(),
    transformOrigin: "center",
    zIndex: isDragging ? 50 : "auto",
    touchAction: "none",
  };

  // ── Rotate ──────────────────────────────────────────────────────────────────
  function handleRotateClick(e: React.MouseEvent): void {
    e.stopPropagation();
    const nextRotation = ROTATIONS[(ROTATIONS.indexOf(position.rotation) + 1) % ROTATIONS.length];
    const canvas = canvasRef.current;
    const newPos = canvas
      ? clampAfterRotate(position.posX, position.posY, effectiveW, effectiveH, nextRotation, canvas.getBoundingClientRect().width, canvas.getBoundingClientRect().height)
      : { posX: position.posX, posY: position.posY };
    const candidateRect = getVisualRect({ posX: newPos.posX, posY: newPos.posY, width: effectiveW, height: effectiveH, rotation: nextRotation });
    const wouldOverlap = otherPositions.some((op) => rectsOverlap(candidateRect, getVisualRect(op), 0));
    if (wouldOverlap) {
      setIsBlocked(true);
      setTimeout(() => setIsBlocked(false), 500);
      return;
    }
    onRotateRequest(cabinet.uuid, nextRotation, newPos);
  }

  // ── Resize ──────────────────────────────────────────────────────────────────
  function handleResizePointerDown(e: React.PointerEvent): void {
    e.stopPropagation();
    e.preventDefault();
    closeHoverCard();
    const canvas = canvasRef.current;
    const maxW = canvas ? canvas.clientWidth - position.posX : 99999;
    const maxH = canvas ? canvas.clientHeight - position.posY : 99999;
    resizeStartRef.current = { x: e.clientX, y: e.clientY, w: position.width, h: position.height };

    function onMove(ev: PointerEvent): void {
      if (!resizeStartRef.current) return;
      const candidateW = Math.max(minDims.width, Math.min(maxW, resizeStartRef.current.w + (ev.clientX - resizeStartRef.current.x)));
      const candidateH = Math.max(minDims.height, Math.min(maxH, resizeStartRef.current.h + (ev.clientY - resizeStartRef.current.y)));
      const snap = computeResizeSnapOffset(position, candidateW, candidateH, otherPositions);
      setResizeDelta({
        dw: candidateW - resizeStartRef.current.w + snap.dw,
        dh: candidateH - resizeStartRef.current.h + snap.dh,
      });
    }

    function onUp(ev: PointerEvent): void {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!resizeStartRef.current) return;
      const candidateW = Math.max(minDims.width, Math.min(maxW, resizeStartRef.current.w + (ev.clientX - resizeStartRef.current.x)));
      const candidateH = Math.max(minDims.height, Math.min(maxH, resizeStartRef.current.h + (ev.clientY - resizeStartRef.current.y)));
      const snap = computeResizeSnapOffset(position, candidateW, candidateH, otherPositions);
      const finalW = Math.round(Math.max(minDims.width, Math.min(maxW, candidateW + snap.dw)));
      const finalH = Math.round(Math.max(minDims.height, Math.min(maxH, candidateH + snap.dh)));
      const candidateRect = getVisualRect({ ...position, width: finalW, height: finalH });
      const wouldOverlap = otherPositions.some((op) => rectsOverlap(candidateRect, getVisualRect(op), 0));
      if (!wouldOverlap) {
        onResizeEnd(cabinet.uuid, finalW, finalH);
      }
      setResizeDelta({ dw: 0, dh: 0 });
      resizeStartRef.current = null;
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <Popover open={hoverOpen && !isDragging}>
      <PopoverAnchor asChild>
        <div
          ref={setNodeRef}
          style={style}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={closeHoverCard}
          onPointerDown={closeHoverCard}
          role="button"
          tabIndex={0}
          aria-pressed={isSelected}
          onClick={() => onCabinetClick(cabinet)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCabinetClick(cabinet); } }}
          className={cn(
            "rounded-lg border-2 flex flex-col items-center justify-center gap-0.5 select-none cursor-pointer transition-[border-color,box-shadow,opacity]",
            "bg-card dark:bg-card/80 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isBlocked
              ? "border-destructive ring-2 ring-destructive/30 shadow-md"
              : isSelected
                ? "border-primary ring-2 ring-primary/30 shadow-md"
                : isMatch
                  ? "border-amber-500 ring-4 ring-amber-400/30 shadow-md"
                  : "border-border hover:border-primary/50 hover:shadow-sm",
            editMode && "border-dashed",
            isDragging && "opacity-80 shadow-xl",
            isMatch === false && !isSelected && "opacity-35",
            cabinet.status === "INACTIVE" && "opacity-50"
          )}
        >
          {editMode && (
            <>
              {/* Rotate — top left */}
              <button
                type="button"
                title={t.inventoryRotate}
                aria-label={t.inventoryRotate}
                className="absolute top-1 left-1 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                onClick={handleRotateClick}
              >
                <RotateCw size={14} />
              </button>

              {/* Drag handle — top right */}
              <div
                {...attributes}
                {...listeners}
                className="absolute top-1 right-1 cursor-grab rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing"
                onClick={(e) => e.stopPropagation()}
              >
                <GripVertical size={14} />
              </div>
            </>
          )}

          {/* Content */}
          <Archive size={16} className={cn(stats.items > 0 ? "text-primary" : "text-muted-foreground")} />
          <span className="text-[11px] font-semibold text-center px-4 leading-tight mt-0.5 whitespace-nowrap">
            {cabinet.name}
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className={cn("text-[9px]", stats.items > 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
              {stats.items} {t.inventoryItemCount}
            </span>
            {stats.expired > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/10 px-1.5 text-[9px] font-medium text-red-600 dark:text-red-400">
                <AlertTriangle size={9} />{stats.expired}
              </span>
            )}
            {stats.expiring > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 text-[9px] font-medium text-amber-600 dark:text-amber-400">
                <AlertTriangle size={9} />{stats.expiring}
              </span>
            )}
          </span>

          {editMode && (
            /* Resize handle — bottom right */
            <div
              className="absolute bottom-0 right-0 flex h-5 w-5 cursor-se-resize items-end justify-end pb-1 pr-1"
              onPointerDown={handleResizePointerDown}
              onClick={(e) => e.stopPropagation()}
            >
              <svg width="9" height="9" viewBox="0 0 8 8" className="text-muted-foreground">
                <path d="M0 8L8 0M4 8L8 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        className="pointer-events-none w-56 p-3"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <CabinetHoverDetails cabinet={cabinet} stats={stats} />
      </PopoverContent>
    </Popover>
  );
}

// ── Hover card ────────────────────────────────────────────────────────────────

interface CabinetHoverDetailsProps {
  cabinet: InventoryCabinetNode;
  stats: CabinetStats;
}

function CabinetHoverDetails({ cabinet, stats }: CabinetHoverDetailsProps): JSX.Element {
  const { t } = useLanguage();
  const isActive = cabinet.status !== "INACTIVE";
  return (
    <div className="flex flex-col gap-2 text-xs">
      <div className="flex items-start gap-2">
        <Archive size={16} className={cn("mt-0.5 shrink-0", stats.items > 0 ? "text-primary" : "text-muted-foreground")} />
        <div className="min-w-0">
          <p className="break-words font-semibold leading-tight">{cabinet.name}</p>
          <p className="text-[11px] text-muted-foreground">
            {cabinet.code} · {isActive ? t.storageStatusActive : t.storageStatusInactive}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t pt-2">
        <p>
          {cabinet.shelves.length} {t.inventoryShelvesLabel} · {stats.items} {t.inventoryItemCount}
        </p>
        {stats.expired > 0 && (
          <p className="flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
            <AlertTriangle size={12} />
            {t.inventoryExpiredCount.replace("{n}", String(stats.expired))}
          </p>
        )}
        {stats.expiring > 0 && (
          <p className="flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
            <AlertTriangle size={12} />
            {t.inventoryExpiringCount.replace("{n}", String(stats.expiring))}
          </p>
        )}
      </div>
      <p className="border-t pt-2 text-[11px] text-muted-foreground">{t.inventoryHoverOpenHint}</p>
    </div>
  );
}

// ── Canvas ────────────────────────────────────────────────────────────────────

export function InventoryCanvas({
  cabinets,
  localPositions,
  selectedCabinetUuid,
  matchedCabinetUuids,
  editMode,
  isLoading,
  onCabinetClick,
  onPositionChange,
  onRotate,
  onSizeChange,
}: Props): JSX.Element {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);

  // Track the space available so the plan can shrink to fit on a phone.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setViewportWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isLoading, cabinets.length]);

  // The floor plan keeps its saved pixel layout. On a screen narrower than the
  // layout, the canvas keeps this width and its wrapper scrolls sideways.
  const contentWidth = useMemo(
    () =>
      Object.values(localPositions).reduce((max, pos) => {
        const rect = getVisualRect(pos);
        return Math.max(max, rect.posX + rect.width + PLACEMENT_MARGIN);
      }, 0),
    [localPositions]
  );

  // Runs synchronously inside dnd-kit — no React state, no re-renders during drag.
  const snapModifier = useMemo<Modifier>(
    () =>
      ({ transform, active }) => {
        if (!active) return transform;
        const snap = computeSnapOffset(active.id as string, transform.x, transform.y, localPositions);
        return { ...transform, x: transform.x + snap.x, y: transform.y + snap.y };
      },
    [localPositions]
  );

  function handleDragEnd(event: DragEndEvent): void {
    const { active, delta } = event;
    const uuid = active.id as string;
    const prev = localPositions[uuid];
    if (!prev) return;
    const canvas = canvasRef.current;
    const canvasW = canvas ? canvas.clientWidth : 99999;
    const canvasH = canvas ? canvas.clientHeight : 99999;

    // When rotated 90/270° the visual W/H swap relative to CSS left/top.
    // The CSS top/left anchors the *unrotated* rect; transformOrigin:center means
    // the visual edges extend symmetrically around the center, so minimum valid
    // posY = visH/2 - height/2 (can be negative for tall-narrow rotated cabinets).
    const isSwapped = prev.rotation === 90 || prev.rotation === 270;
    const visW = isSwapped ? prev.height : prev.width;
    const visH = isSwapped ? prev.width : prev.height;
    const pad = CANVAS_PADDING;
    const minX = Math.round((visW - prev.width)  / 2) + pad;
    const minY = Math.round((visH - prev.height) / 2) + pad;
    const maxX = Math.round(canvasW - (prev.width  + visW) / 2) - pad;
    const maxY = Math.round(canvasH - (prev.height + visH) / 2) - pad;

    // Recompute snap for the final delta to stay in sync with what the modifier showed.
    const snap = computeSnapOffset(uuid, delta.x, delta.y, localPositions);

    const newPosX = Math.round(Math.max(minX, Math.min(maxX, prev.posX + delta.x + snap.x)));
    const newPosY = Math.round(Math.max(minY, Math.min(maxY, prev.posY + delta.y + snap.y)));

    const candidateRect = getVisualRect({ ...prev, posX: newPosX, posY: newPosY });
    const wouldOverlap = Object.entries(localPositions).some(([id, pos]) => {
      if (id === uuid) return false;
      return rectsOverlap(candidateRect, getVisualRect(pos), 0);
    });

    if (!wouldOverlap) {
      onPositionChange(uuid, { posX: newPosX, posY: newPosY });
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ height: CANVAS_HEIGHT }}>
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (cabinets.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-sm text-muted-foreground px-6 text-center"
        style={{ height: CANVAS_HEIGHT }}
      >
        {t.inventoryNoCabinets}
      </div>
    );
  }

  // Viewing: the whole plan is scaled down to fit the screen. Editing keeps
  // real size (drag maths are in canvas pixels) and scrolls sideways instead.
  const CANVAS_MARGIN = 24;
  const scale = !editMode && viewportWidth && contentWidth > viewportWidth - CANVAS_MARGIN
    ? Math.max(0.4, (viewportWidth - CANVAS_MARGIN) / contentWidth)
    : 1;

  return (
    <DndContext modifiers={[snapModifier]} onDragEnd={handleDragEnd}>
      <div ref={viewportRef} className={cn(scale < 1 ? "overflow-hidden" : "overflow-x-auto")}>
      <div style={scale < 1 ? { height: CANVAS_HEIGHT * scale + CANVAS_MARGIN } : undefined}>
      <div
        ref={canvasRef}
        className={cn(
          "relative overflow-hidden m-3 rounded-lg",
          editMode ? "bg-primary/[0.03] ring-1 ring-dashed ring-primary/30" : "bg-muted/20"
        )}
        style={{
          height: CANVAS_HEIGHT,
          minWidth: contentWidth,
          ...(scale < 1 && { width: contentWidth, transform: `scale(${scale})`, transformOrigin: "top left" }),
        }}
      >
        {/* Dot-grid — full canvas coverage */}
        <div
          className={cn("absolute inset-0 pointer-events-none dark:opacity-20", editMode ? "opacity-60" : "opacity-30")}
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {cabinets.map((cabinet) => {
          const pos = localPositions[cabinet.uuid];
          if (!pos) return null;
          return (
            <DraggableCabinet
              key={cabinet.uuid}
              cabinet={cabinet}
              position={pos}
              isSelected={selectedCabinetUuid === cabinet.uuid}
              isMatch={matchedCabinetUuids ? matchedCabinetUuids.has(cabinet.uuid) : null}
              editMode={editMode}
              canvasRef={canvasRef}
              onCabinetClick={onCabinetClick}
              onRotateRequest={onRotate}
              onResizeEnd={onSizeChange}
              otherPositions={Object.entries(localPositions)
                .filter(([id]) => id !== cabinet.uuid)
                .map(([, p]) => p)}
            />
          );
        })}
      </div>
      </div>
      </div>
    </DndContext>
  );
}

// ── Default position builder ──────────────────────────────────────────────────
// Pass existingPositions to avoid overlap with already-placed cabinets.

export function buildDefaultPositions(
  cabinets: InventoryCabinetNode[],
  itemLabel: string = "item",
  existingPositions: Record<string, CanvasPosition> = {}
): Record<string, CanvasPosition> {
  const result: Record<string, CanvasPosition> = {};

  // Seed occupied list from already-placed cabinets
  const occupied: Array<{ posX: number; posY: number; width: number; height: number }> =
    Object.values(existingPositions).map(({ posX, posY, width, height }) => ({
      posX, posY, width, height,
    }));

  // First: cabinets with saved positions from the backend
  for (const cab of cabinets) {
    if (cab.posX === null || cab.posY === null) continue;
    const dims = computeMinDimensions(cab, itemLabel);
    const w = cab.width ?? dims.width;
    const h = cab.height ?? dims.height;
    result[cab.uuid] = {
      posX: cab.posX, posY: cab.posY,
      width: w, height: h,
      rotation: (cab.rotation ?? 0) as CabinetRotation,
    };
    occupied.push({ posX: cab.posX, posY: cab.posY, width: w, height: h });
  }

  // Second: cabinets with no saved position — find a free spot
  for (const cab of cabinets) {
    if (cab.posX !== null && cab.posY !== null) continue;
    const dims = computeMinDimensions(cab, itemLabel);
    const spot = findFreeSpot(dims.width, dims.height, occupied);
    result[cab.uuid] = { ...spot, width: dims.width, height: dims.height, rotation: 0 };
    occupied.push({ ...spot, width: dims.width, height: dims.height });
  }

  return result;
}
