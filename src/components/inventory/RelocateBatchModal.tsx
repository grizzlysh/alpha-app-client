import type { JSX } from "react";
import { useState } from "react";
import { ArrowRightLeft, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { InventoryBinPicker } from "@/components/inventory/InventoryBinPicker";
import { EMPTY_PICK } from "@/components/inventory/inventoryUtils";
import type { BinPick } from "@/components/inventory/inventoryUtils";
import { useRelocateStock } from "@/components/inventory/useRelocateStock";
import type { InventoryBinItem, InventoryCabinetNode } from "@/types/inventory";

interface Props {
  item: InventoryBinItem;
  /** Where the batch is now. */
  fromLabel: string;
  fromBinUuid: string;
  cabinets: InventoryCabinetNode[];
  onClose: () => void;
}

export function RelocateBatchModal({ item, fromLabel, fromBinUuid, cabinets, onClose }: Props): JSX.Element {
  const { t } = useLanguage();
  const [pick, setPick] = useState<BinPick>(EMPTY_PICK);
  const { mutate, isPending } = useRelocateStock(onClose);

  const move = (binUuid: string | null) => mutate({ stockDetailUuids: item.stockDetailUuids, binUuid });

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent className="max-w-xl p-0" onInteractOutside={(e) => { if (isPending) e.preventDefault(); }}>
        <DialogHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border px-6 py-4">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-base">{t.inventoryMoveTitle}</DialogTitle>
            <DialogDescription className="name-case truncate text-xs">
              {item.medicine.name} · {t.inventoryBatchLabel} {item.batchNumber}
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-lg bg-muted px-3 py-2 text-sm">
            <span className="text-muted-foreground">{fromLabel}</span>
            <span className="ml-2 font-medium">
              {item.remainingPieces} {item.medicine.unit}
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">{t.inventoryMoveTo}</p>
            <InventoryBinPicker cabinets={cabinets} value={pick} onChange={setPick} excludeBinUuid={fromBinUuid} disabled={isPending} />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="ghost"
            className="rounded-xl text-muted-foreground sm:mr-auto"
            disabled={isPending}
            onClick={() => move(null)}
          >
            {t.inventoryRemoveFromBin}
          </Button>
          <Button type="button" variant="outline" className="rounded-xl" onClick={onClose} disabled={isPending}>
            {t.cancel}
          </Button>
          <Button type="button" className="min-w-[7rem] rounded-xl" disabled={!pick.binUuid || isPending} onClick={() => move(pick.binUuid)}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.inventoryMoveBatch}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
