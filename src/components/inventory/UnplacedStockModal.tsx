import type { JSX } from "react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Loader2, PackagePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";
import { getUnplacedItems } from "@/service/inventoryService";
import { InventoryBinPicker } from "@/components/inventory/InventoryBinPicker";
import { EMPTY_PICK } from "@/components/inventory/inventoryUtils";
import type { BinPick } from "@/components/inventory/inventoryUtils";
import { ExpiryBadge } from "@/components/inventory/InventoryBinItems";
import { useRelocateStock } from "@/components/inventory/useRelocateStock";
import type { InventoryCabinetNode } from "@/types/inventory";

interface Props {
  cabinets: InventoryCabinetNode[];
  onClose: () => void;
}

/** Batches received without a bin: tick some, pick the bin, move them. */
export function UnplacedStockModal({ cabinets, onClose }: Props): JSX.Element {
  const { t } = useLanguage();
  const { data, isLoading } = useQuery({ queryKey: ["inventory-unplaced"], queryFn: getUnplacedItems });
  const items = useMemo(() => data?.data ?? [], [data]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<BinPick>(EMPTY_PICK);
  const { mutate, isPending } = useRelocateStock(() => setSelected(new Set()));

  // Drop ticks of batches that are gone after a move.
  const visibleSelected = items.filter((i) => selected.has(i.uuid));
  const allSelected = items.length > 0 && visibleSelected.length === items.length;

  function toggle(uuid: string): void {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid); else next.add(uuid);
      return next;
    });
  }

  function submit(): void {
    if (!pick.binUuid || visibleSelected.length === 0) return;
    mutate({ stockDetailUuids: visibleSelected.flatMap((i) => i.stockDetailUuids), binUuid: pick.binUuid });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 p-0" onInteractOutside={(e) => { if (isPending) e.preventDefault(); }}>
        <DialogHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border px-6 py-4">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <PackagePlus className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-base">{t.inventoryUnplacedTitle}</DialogTitle>
            <DialogDescription className="text-xs">{t.inventoryUnplacedDesc}</DialogDescription>
          </div>
        </DialogHeader>

        <div className="min-h-[200px] flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 text-green-500/70" />
              {t.inventoryUnplacedEmpty}
            </div>
          ) : (
            <>
              <label className="sticky top-0 z-10 flex cursor-pointer items-center gap-3 border-b border-border bg-muted/60 px-6 py-2 text-xs font-medium text-muted-foreground backdrop-blur">
                <Checkbox
                  size="sm"
                  checked={allSelected}
                  indeterminate={!allSelected && visibleSelected.length > 0}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(items.map((i) => i.uuid)))}
                />
                {t.inventorySelectAll} ({items.length})
              </label>
              <ul>
                {items.map((item) => (
                  <li key={item.uuid}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 border-b border-border px-6 py-2.5 transition-colors hover:bg-muted/40",
                        selected.has(item.uuid) && "bg-primary/5"
                      )}
                    >
                      <Checkbox size="sm" checked={selected.has(item.uuid)} onChange={() => toggle(item.uuid)} />
                      <div className="min-w-0 flex-1">
                        <p className="name-case truncate text-sm font-medium">{item.medicine.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.inventoryBatchLabel} {item.batchNumber} · ED {format(new Date(item.expiryDate), "dd MMM yyyy")}
                        </p>
                      </div>
                      <ExpiryBadge status={item.expiryStatus} />
                      <span className="w-20 flex-shrink-0 text-right text-sm font-medium tabular-nums">
                        {item.remainingPieces} <span className="text-xs font-normal text-muted-foreground">{item.medicine.unit}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-border px-6 py-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{t.inventoryMoveTo}</p>
              <InventoryBinPicker cabinets={cabinets} value={pick} onChange={setPick} disabled={isPending} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="rounded-xl" onClick={onClose} disabled={isPending}>
                {t.cancel}
              </Button>
              <Button
                type="button"
                className="min-w-[9rem] rounded-xl"
                disabled={!pick.binUuid || visibleSelected.length === 0 || isPending}
                onClick={submit}
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {visibleSelected.length > 0 ? t.inventoryMoveSelected.replace("{n}", String(visibleSelected.length)) : t.inventoryMoveBatch}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
