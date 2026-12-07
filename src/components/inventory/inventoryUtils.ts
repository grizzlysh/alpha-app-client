import type { InventoryCabinetNode } from "@/types/inventory";

export interface CabinetStats {
  /** Batches in stock across all bins of the cabinet. */
  items: number;
  expiring: number;
  expired: number;
}

export function cabinetStats(cabinet: InventoryCabinetNode): CabinetStats {
  const bins = cabinet.shelves.flatMap((s) => s.bins);
  return {
    items: bins.reduce((n, b) => n + b.itemCount, 0),
    expiring: bins.reduce((n, b) => n + b.expiringCount, 0),
    expired: bins.reduce((n, b) => n + b.expiredCount, 0),
  };
}

/** A cabinet → shelf → bin choice; empty strings while not chosen yet. */
export interface BinPick {
  cabinetUuid: string;
  shelfUuid: string;
  binUuid: string;
}

export const EMPTY_PICK: BinPick = { cabinetUuid: "", shelfUuid: "", binUuid: "" };
