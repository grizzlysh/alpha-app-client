import type { JSX } from "react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Warehouse, PencilRuler, Check, Undo2, PackagePlus, AlertTriangle, MapPin } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { useScrollAwareTitle } from "@/hooks/useScrollAwareTitle";
import { LiveToastMessage } from "@/components/shared/LiveToastMessage";
import { InventoryCanvas, buildDefaultPositions } from "@/components/inventory/InventoryCanvas";
import { InventoryCabinetView } from "@/components/inventory/InventoryCabinetView";
import { InventoryBinItems } from "@/components/inventory/InventoryBinItems";
import { InventoryLocate } from "@/components/inventory/InventoryLocate";
import { RelocateBatchModal } from "@/components/inventory/RelocateBatchModal";
import { UnplacedStockModal } from "@/components/inventory/UnplacedStockModal";
import { getInventoryTree, getBinItems, getUnplacedItems, updateCabinetPosition } from "@/service/inventoryService";
import { getApiErrorMessage } from "@/utils/apiError";
import type {
  InventoryBinItem,
  InventoryCabinetNode,
  InventoryLocateResult,
  InventoryMedicineLocation,
  CanvasPosition,
  CabinetRotation,
} from "@/types/inventory";

export default function InventoryPage(): JSX.Element {
  const { t, language } = useLanguage();
  const can = useCan();
  const canEdit = can("storage.update");
  const pageTitleRef = useScrollAwareTitle();
  const queryClient = useQueryClient();

  // ── Tree data ───────────────────────────────────────────────────────────────
  const { data: treeData, isLoading: treeLoading } = useQuery({
    queryKey: ["inventory-tree"],
    queryFn: getInventoryTree,
  });
  const cabinets = useMemo(() => treeData?.data ?? [], [treeData]);

  const { data: unplacedData } = useQuery({ queryKey: ["inventory-unplaced"], queryFn: getUnplacedItems });
  const unplacedCount = unplacedData?.data?.length ?? 0;

  // ── Layout editing ──────────────────────────────────────────────────────────
  const [editMode, setEditMode] = useState(false);
  const [localPositions, setLocalPositions] = useState<Record<string, CanvasPosition>>({});
  const localPositionsRef = useRef(localPositions);
  localPositionsRef.current = localPositions;
  const [changedUuids, setChangedUuids] = useState<Set<string>>(new Set());
  const [isSavingLayout, setIsSavingLayout] = useState(false);

  // Place every cabinet that has no position yet (incremental, never moves placed ones).
  useEffect(() => {
    if (cabinets.length === 0) return;
    setLocalPositions((prev) => {
      const missing = cabinets.filter((c) => !(c.uuid in prev));
      if (missing.length === 0) return prev;
      return { ...prev, ...buildDefaultPositions(missing, t.inventoryShelvesLabel, prev) };
    });
  }, [cabinets, t.inventoryShelvesLabel]);

  function markChanged(uuid: string): void {
    setChangedUuids((prev) => new Set(prev).add(uuid));
  }

  function handlePositionChange(cabinetUuid: string, pos: { posX: number; posY: number }): void {
    setLocalPositions((prev) => ({ ...prev, [cabinetUuid]: { ...prev[cabinetUuid], ...pos } }));
    markChanged(cabinetUuid);
  }

  function handleRotate(cabinetUuid: string, rotation: CabinetRotation, pos: { posX: number; posY: number }): void {
    setLocalPositions((prev) => ({ ...prev, [cabinetUuid]: { ...prev[cabinetUuid], rotation, posX: pos.posX, posY: pos.posY } }));
    markChanged(cabinetUuid);
  }

  function handleSizeChange(cabinetUuid: string, width: number, height: number): void {
    if (!localPositions[cabinetUuid]) return;
    setLocalPositions((prev) => ({ ...prev, [cabinetUuid]: { ...prev[cabinetUuid], width, height } }));
    markChanged(cabinetUuid);
  }

  function discardLayout(): void {
    setLocalPositions(buildDefaultPositions(cabinets, t.inventoryShelvesLabel));
    setChangedUuids(new Set());
    setEditMode(false);
  }

  async function handleSaveLayout(): Promise<void> {
    if (changedUuids.size === 0) { setEditMode(false); return; }
    setIsSavingLayout(true);
    try {
      await Promise.all(
        [...changedUuids].map((uuid) => {
          const pos = localPositionsRef.current[uuid];
          return updateCabinetPosition(uuid, {
            posX: pos.posX,
            posY: pos.posY,
            rotation: pos.rotation,
            width: pos.width,
            height: pos.height,
          });
        })
      );
      queryClient.invalidateQueries({ queryKey: ["inventory-tree"] });
      toast.success(<LiveToastMessage getMessage={(tr) => tr.inventoryCanvasSaveSuccess} />);
      setChangedUuids(new Set());
      setEditMode(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, language, t.unexpectedError));
    } finally {
      setIsSavingLayout(false);
    }
  }

  // ── Selection (by uuid, so a refetched tree never leaves stale objects) ────
  const [selectedCabinetUuid, setSelectedCabinetUuid] = useState<string | null>(null);
  const [selectedBinUuid, setSelectedBinUuid] = useState<string | null>(null);
  const selectedCabinet = cabinets.find((c) => c.uuid === selectedCabinetUuid) ?? null;
  const selectedShelf = selectedCabinet?.shelves.find((s) => s.bins.some((b) => b.uuid === selectedBinUuid)) ?? null;
  const selectedBin = selectedShelf?.bins.find((b) => b.uuid === selectedBinUuid) ?? null;

  function selectCabinet(cabinet: InventoryCabinetNode): void {
    if (cabinet.uuid !== selectedCabinetUuid) setSelectedBinUuid(null);
    setSelectedCabinetUuid(cabinet.uuid);
  }

  // ── Search: where is a medicine ─────────────────────────────────────────────
  const [locateResults, setLocateResults] = useState<InventoryLocateResult[] | null>(null);
  const handleLocateResults = useCallback((r: InventoryLocateResult[] | null) => setLocateResults(r), []);

  const matches = useMemo(() => {
    if (!locateResults) return null;
    const locations = locateResults.flatMap((r) => r.locations);
    return {
      cabinets: new Set(locations.map((l) => l.cabinet.uuid)),
      bins: new Set(locations.map((l) => l.bin.uuid)),
      medicines: new Set(locateResults.map((r) => r.medicine.uuid)),
    };
  }, [locateResults]);

  function pickLocation(loc: InventoryMedicineLocation): void {
    setSelectedCabinetUuid(loc.cabinet.uuid);
    setSelectedBinUuid(loc.bin.uuid);
  }

  // ── Bin items ───────────────────────────────────────────────────────────────
  const { data: binItemsData, isLoading: binItemsLoading } = useQuery({
    queryKey: ["inventory-bin-items", selectedBinUuid],
    queryFn: () => getBinItems(selectedBinUuid!),
    enabled: !!selectedBin,
  });
  const binItems = binItemsData?.data ?? [];
  const binPath = selectedCabinet && selectedShelf ? `${selectedCabinet.name} › ${selectedShelf.name}` : undefined;

  // ── Modals ──────────────────────────────────────────────────────────────────
  const [moving, setMoving] = useState<InventoryBinItem | null>(null);
  const [placingUnplaced, setPlacingUnplaced] = useState(false);

  const matchCount = matches?.bins.size ?? 0;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="flex h-full flex-col gap-4">
      <div ref={pageTitleRef}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t.navInventory}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{t.inventorySubtitle}</p>
      </div>

      {/* Floor plan */}
      <Card className="flex-shrink-0 overflow-visible">
        <div className="flex flex-col gap-2 border-b px-4 py-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Warehouse className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{t.inventoryCanvasTitle}</span>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
            {editMode ? (
              <>
                <span className="hidden text-xs text-muted-foreground lg:inline">{t.inventoryEditHint}</span>
                <Button size="sm" variant="ghost" className="h-8 gap-1.5 rounded-lg" disabled={isSavingLayout} onClick={discardLayout}>
                  <Undo2 className="h-3.5 w-3.5" />
                  {t.inventoryDiscardChanges}
                </Button>
                <Button size="sm" className="h-8 gap-1.5 rounded-lg" disabled={isSavingLayout} onClick={handleSaveLayout}>
                  {isSavingLayout ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : changedUuids.size > 0 ? <Save className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {changedUuids.size > 0 ? t.save : t.inventoryDoneEditing}
                </Button>
              </>
            ) : (
              <>
                <InventoryLocate onResults={handleLocateResults} onPick={pickLocation} />
                {unplacedCount > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 gap-1.5 rounded-xl border-amber-500/50 text-amber-700 hover:bg-amber-500/10 dark:text-amber-400"
                    onClick={() => setPlacingUnplaced(true)}
                  >
                    <PackagePlus className="h-4 w-4" />
                    {t.inventoryUnplacedButton}
                    <span className="rounded-full bg-amber-500/15 px-1.5 text-xs font-semibold">{unplacedCount}</span>
                  </Button>
                )}
                {canEdit && cabinets.length > 0 && (
                  <Button size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl" onClick={() => setEditMode(true)}>
                    <PencilRuler className="h-4 w-4" />
                    {t.inventoryEditLayout}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {editMode && <p className="border-b bg-primary/5 px-4 py-2 text-xs text-muted-foreground lg:hidden">{t.inventoryEditHint}</p>}

        <InventoryCanvas
          cabinets={cabinets}
          localPositions={localPositions}
          selectedCabinetUuid={selectedCabinetUuid}
          matchedCabinetUuids={editMode ? null : matches?.cabinets ?? null}
          editMode={editMode}
          isLoading={treeLoading}
          onCabinetClick={selectCabinet}
          onPositionChange={handlePositionChange}
          onRotate={handleRotate}
          onSizeChange={handleSizeChange}
        />

        {!editMode && cabinets.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2 text-[11px] text-muted-foreground">
            {matches ? (
              <span className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                <MapPin className="h-3.5 w-3.5" />
                {t.inventoryLocateHint} · {t.inventoryLocateFoundIn.replace("{n}", String(matchCount))}
              </span>
            ) : (
              <>
                <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-amber-500" />{t.inventoryLegendExpiring}</span>
                <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-red-500" />{t.inventoryLegendExpired}</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border-2 border-amber-500" />{t.inventoryLegendMatch}</span>
              </>
            )}
          </div>
        )}
      </Card>

      {/* Cabinet (shelves × bins) + bin contents */}
      <div className="grid flex-1 gap-4 md:min-h-[380px] md:grid-cols-[minmax(300px,2fr)_3fr]">
        <InventoryCabinetView
          cabinets={cabinets}
          selectedCabinet={selectedCabinet}
          selectedBinUuid={selectedBinUuid}
          matchedBinUuids={matches?.bins ?? null}
          matchedCabinetUuids={matches?.cabinets ?? null}
          onCabinetClick={selectCabinet}
          onBinClick={(bin) => setSelectedBinUuid(bin.uuid)}
          onBack={() => { setSelectedCabinetUuid(null); setSelectedBinUuid(null); }}
        />
        <div className="min-h-[240px] min-w-0">
          <InventoryBinItems
            binItems={binItems}
            isLoading={binItemsLoading}
            selectedBin={selectedBin}
            binPath={binPath}
            highlightMedicineUuids={matches?.medicines ?? null}
            onMove={canEdit ? setMoving : undefined}
          />
        </div>
      </div>

      {moving && selectedBin && (
        <RelocateBatchModal
          item={moving}
          fromLabel={`${binPath} › ${selectedBin.name}`}
          fromBinUuid={selectedBin.uuid}
          cabinets={cabinets}
          onClose={() => setMoving(null)}
        />
      )}
      {placingUnplaced && <UnplacedStockModal cabinets={cabinets} onClose={() => setPlacingUnplaced(false)} />}
    </div>
  );
}
