import type { JSX } from "react";
import { Box, PackageOpen, Loader2, ArrowRightLeft } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/utils/cn";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import type { InventoryBinItem, InventoryBinNode, ExpiryStatus } from "@/types/inventory";

// ── Expiry badge ──────────────────────────────────────────────────────────────

const EXPIRY_STYLES: Record<ExpiryStatus, string> = {
  OK: "bg-green-500/10 text-green-600 dark:text-green-400",
  EXPIRING_SOON: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  EXPIRED: "bg-red-500/10 text-red-600 dark:text-red-400",
};

export function ExpiryBadge({ status }: { status: ExpiryStatus }): JSX.Element {
  const { t } = useLanguage();
  const label: Record<ExpiryStatus, string> = {
    OK: t.inventoryExpiryOk,
    EXPIRING_SOON: t.inventoryExpirySoon,
    EXPIRED: t.inventoryExpired,
  };
  return (
    <span className={cn("flex-shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-medium", EXPIRY_STYLES[status])}>
      {label[status]}
    </span>
  );
}

// ── Bin item card ─────────────────────────────────────────────────────────────

function BinItemCard({ item, onMove }: { item: InventoryBinItem; onMove?: (item: InventoryBinItem) => void }): JSX.Element {
  const { t } = useLanguage();

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-card p-3",
        item.expiryStatus === "EXPIRED" && "border-red-500/40",
        item.expiryStatus === "EXPIRING_SOON" && "border-amber-500/40"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="name-case text-sm font-semibold leading-tight">{item.medicine.name}</p>
        <ExpiryBadge status={item.expiryStatus} />
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <span className="text-muted-foreground">{t.inventoryBatchLabel}</span>
        <span className="truncate font-medium">{item.batchNumber}</span>

        <span className="text-muted-foreground">{t.inventoryExpiryLabel}</span>
        <span>{format(new Date(item.expiryDate), "dd MMM yyyy")}</span>

        <span className="text-muted-foreground">{t.inventoryRemainingLabel}</span>
        <span className="font-medium">
          {item.remainingPieces} {item.medicine.unit}
        </span>

        <span className="text-muted-foreground">{t.inventoryDistributorLabel}</span>
        <span className="name-case truncate" title={item.distributors.map((d) => d.name).join(", ")}>
          {item.distributors.map((d) => d.name).join(", ")}
        </span>
      </div>

      {onMove && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-auto h-7 gap-1.5 self-start rounded-lg px-2.5 text-xs"
          onClick={() => onMove(item)}
        >
          <ArrowRightLeft className="h-3 w-3" />
          {t.inventoryMoveBatch}
        </Button>
      )}
    </div>
  );
}

// ── Bin items panel ───────────────────────────────────────────────────────────

interface Props {
  binItems: InventoryBinItem[];
  isLoading: boolean;
  selectedBin: InventoryBinNode | null;
  /** "Lemari A › Rak 1" — where the selected bin is. */
  binPath?: string;
  /** Medicine to point out, from the floor-plan search. */
  highlightMedicineUuids?: Set<string> | null;
  onMove?: (item: InventoryBinItem) => void;
}

export function InventoryBinItems({
  binItems,
  isLoading,
  selectedBin,
  binPath,
  highlightMedicineUuids,
  onMove,
}: Props): JSX.Element {
  const { t } = useLanguage();

  if (!selectedBin) {
    return (
      <Card className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <Box className="h-10 w-10 text-muted-foreground/30" />
        <p className="max-w-[220px] text-sm text-muted-foreground">{t.inventorySelectBinPrompt}</p>
      </Card>
    );
  }

  // Search matches first, then the order the server sends (earliest expiry first).
  const sorted = highlightMedicineUuids
    ? [...binItems].sort(
        (a, b) => Number(highlightMedicineUuids.has(b.medicine.uuid)) - Number(highlightMedicineUuids.has(a.medicine.uuid))
      )
    : binItems;

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex flex-shrink-0 items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Box className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {selectedBin.name} <span className="text-xs font-normal text-muted-foreground">· {selectedBin.code}</span>
            </p>
            {binPath && <p className="truncate text-xs text-muted-foreground">{binPath}</p>}
          </div>
        </div>
        <span className="flex-shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {binItems.length} {t.inventoryBatchesInBin}
        </span>
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : binItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <PackageOpen className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm font-medium">{t.inventoryBinEmpty}</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3">
            {sorted.map((item) => (
              <div
                key={item.uuid}
                className={cn(
                  "rounded-lg",
                  highlightMedicineUuids?.has(item.medicine.uuid) && "ring-2 ring-amber-400/60"
                )}
              >
                <BinItemCard item={item} onMove={onMove} />
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
