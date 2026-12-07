import type { JSX } from "react";
import { AlertTriangle, ArrowLeft, Archive, ChevronRight, Layers } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/utils/cn";
import { useLanguage } from "@/hooks/useLanguage";
import { cabinetStats } from "@/components/inventory/inventoryUtils";
import type { InventoryBinNode, InventoryCabinetNode } from "@/types/inventory";

interface Props {
  cabinets: InventoryCabinetNode[];
  selectedCabinet: InventoryCabinetNode | null;
  selectedBinUuid: string | null;
  /** Bins / cabinets holding the searched medicine; null when no search is running. */
  matchedBinUuids: Set<string> | null;
  matchedCabinetUuids: Set<string> | null;
  onCabinetClick: (cabinet: InventoryCabinetNode) => void;
  onBinClick: (bin: InventoryBinNode, shelfUuid: string) => void;
  onBack: () => void;
}

function WarnPills({ expiring, expired }: { expiring: number; expired: number }): JSX.Element | null {
  const { t } = useLanguage();
  if (!expiring && !expired) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {expired > 0 && (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/10 px-1.5 py-px text-[10px] font-medium text-red-600 dark:text-red-400">
          <AlertTriangle className="h-2.5 w-2.5" />
          {t.inventoryExpiredCount.replace("{n}", String(expired))}
        </span>
      )}
      {expiring > 0 && (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 py-px text-[10px] font-medium text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-2.5 w-2.5" />
          {t.inventoryExpiringCount.replace("{n}", String(expiring))}
        </span>
      )}
    </span>
  );
}

/**
 * Left panel under the floor plan: the list of cabinets, or — once one is
 * picked — that cabinet drawn as shelves (rows) of bins (tiles).
 */
export function InventoryCabinetView({
  cabinets,
  selectedCabinet,
  selectedBinUuid,
  matchedBinUuids,
  matchedCabinetUuids,
  onCabinetClick,
  onBinClick,
  onBack,
}: Props): JSX.Element {
  const { t } = useLanguage();

  // ── All cabinets ───────────────────────────────────────────────────────────
  if (!selectedCabinet) {
    return (
      <Card className="flex h-full flex-col overflow-hidden">
        <div className="flex min-h-[44px] items-center border-b bg-muted/40 px-4 py-2">
          <p className="text-xs text-muted-foreground">{t.inventorySelectCabinetPrompt}</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {cabinets.length === 0 ? (
            <p className="p-4 text-center text-xs text-muted-foreground">{t.inventoryNoCabinets}</p>
          ) : (
            cabinets.map((cabinet) => {
              const stats = cabinetStats(cabinet);
              const isMatch = matchedCabinetUuids?.has(cabinet.uuid);
              return (
                <button
                  key={cabinet.uuid}
                  type="button"
                  onClick={() => onCabinetClick(cabinet)}
                  className={cn(
                    "flex w-full items-center gap-3 border-b px-4 py-2.5 text-left transition-colors hover:bg-muted/50",
                    isMatch && "bg-amber-500/10",
                    matchedCabinetUuids && !isMatch && "opacity-50",
                    cabinet.status === "INACTIVE" && "opacity-50"
                  )}
                >
                  <Archive className={cn("h-4 w-4 flex-shrink-0", stats.items > 0 ? "text-primary" : "text-muted-foreground")} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{cabinet.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {cabinet.code} · {cabinet.shelves.length} {t.inventoryShelvesLabel} · {stats.items} {t.inventoryItemCount}
                    </p>
                    <WarnPills expiring={stats.expiring} expired={stats.expired} />
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                </button>
              );
            })
          )}
        </div>
      </Card>
    );
  }

  // ── One cabinet: shelves × bins ────────────────────────────────────────────
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex min-h-[44px] items-center gap-2 border-b bg-muted/40 px-2 py-1.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.inventoryAllCabinets}
        </button>
        <ChevronRight className="h-3 w-3 text-muted-foreground" />
        <span className="truncate text-sm font-semibold">{selectedCabinet.name}</span>
        <span className="text-xs text-muted-foreground">{selectedCabinet.code}</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {selectedCabinet.shelves.length === 0 ? (
          <p className="p-4 text-center text-xs text-muted-foreground">{t.inventoryNoShelves}</p>
        ) : (
          selectedCabinet.shelves.map((shelf) => (
            <div key={shelf.uuid} className={cn("rounded-lg border bg-muted/20", shelf.status === "INACTIVE" && "opacity-50")}>
              <div className="flex items-center gap-2 border-b px-3 py-1.5">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold">{shelf.name}</span>
                <span className="text-[11px] text-muted-foreground">{shelf.code}</span>
              </div>
              {shelf.bins.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">{t.inventoryNoBins}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-3">
                  {shelf.bins.map((bin) => {
                    const isSelected = selectedBinUuid === bin.uuid;
                    const isMatch = matchedBinUuids?.has(bin.uuid);
                    const empty = bin.itemCount === 0;
                    return (
                      <button
                        key={bin.uuid}
                        type="button"
                        onClick={() => onBinClick(bin, shelf.uuid)}
                        aria-pressed={isSelected}
                        className={cn(
                          "flex min-h-[64px] flex-col items-start gap-0.5 rounded-md border bg-card px-2.5 py-2 text-left transition-all",
                          "hover:border-primary/50 hover:shadow-sm",
                          empty && "border-dashed bg-transparent",
                          isMatch && "border-amber-500 bg-amber-500/10 ring-2 ring-amber-400/40",
                          matchedBinUuids && !isMatch && "opacity-50",
                          isSelected && "border-primary ring-2 ring-primary/30",
                          bin.status === "INACTIVE" && "opacity-50"
                        )}
                      >
                        <span className="w-full truncate text-xs font-semibold">{bin.name}</span>
                        <span className="w-full truncate text-[10px] text-muted-foreground">{bin.code}</span>
                        <span className={cn("text-[11px]", empty ? "text-muted-foreground" : "font-medium text-foreground")}>
                          {empty ? t.inventoryEmptyBin : `${bin.itemCount} ${t.inventoryBatchesInBin}`}
                        </span>
                        <WarnPills expiring={bin.expiringCount} expired={bin.expiredCount} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
