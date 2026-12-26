import type { ReportDateRangeParams, ReportFilterMode } from "@/types/report";

export function formatCurrency(value: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Math.round(value)
  )}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildDateParams(
  mode: ReportFilterMode,
  dateFrom: string,
  dateTo: string
): ReportDateRangeParams {
  if (mode === "monthly") return { period: "monthly" };
  if (mode === "custom" && dateFrom && dateTo) return { dateFrom, dateTo };
  return {};
}

// Column keys each paged report list can sort by on the server (mirrors the
// server's reports.validation.ts). Other columns are computed per row.
export const SALES_SORT_KEYS = ["saleNo", "date", "patient", "type", "status", "total", "discPct", "discAmt", "ppn", "grand", "paid", "payStatus"] as const;
export const PURCHASE_SORT_KEYS = ["number", "date", "distributor", "po", "total", "paid", "status"] as const;
export const INVENTORY_SORT_KEYS = ["name", "unit", "pieces", "reorder", "basePrice"] as const;
export const MOVEMENT_SORT_KEYS = ["date", "medicine", "batch", "type", "reason", "qty", "before", "after"] as const;
export const DISPOSAL_SORT_KEYS = ["number", "date", "medicine", "batch", "qty", "reason", "status"] as const;
export const RETURN_SORT_KEYS = ["number", "date", "distributor", "medicine", "batch", "qty", "reason", "status"] as const;
