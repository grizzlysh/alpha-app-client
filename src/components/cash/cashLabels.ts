import type { Translations } from "@/configs/i18n";
import type { CashAccountKind, CashEntry, CashEntrySource, CashEntryStatus } from "@/types/cash";

export { formatCurrency } from "@/components/sales/salesUtils";

const SOURCE_KEYS = {
  SALE: "cashSourceSale",
  DEBT_PAYMENT: "cashSourceDebtPayment",
  REFUND: "cashSourceRefund",
  INVOICE: "cashSourceInvoice",
  MANUAL: "cashSourceManual",
  TRANSFER: "cashSourceTransfer",
  SHIFT_DIFFERENCE: "cashSourceShiftDifference",
  REPAYMENT: "cashSourceRepayment",
  LOAN: "cashSourceLoan",
  LOAN_PAYMENT: "cashSourceLoanPayment",
} as const satisfies Record<CashEntrySource, keyof Translations>;

export const CASH_SOURCES = Object.keys(SOURCE_KEYS) as CashEntrySource[];
export const CASH_STATUSES: CashEntryStatus[] = ["PENDING", "APPROVED", "REJECTED", "REPAID", "VOID"];

export const sourceLabel = (source: CashEntrySource, t: Translations): string => t[SOURCE_KEYS[source]];

export const statusLabel = (status: CashEntryStatus, t: Translations): string =>
  ({
    PENDING: t.cashStatusPending,
    APPROVED: t.cashStatusApproved,
    REJECTED: t.cashStatusRejected,
    REPAID: t.cashStatusRepaid,
    VOID: t.cashStatusVoid,
  })[status];

/** Badge colour of a status, as StatusBadge names them. */
export const statusTone = (status: CashEntryStatus): string =>
  ({ PENDING: "PENDING", APPROVED: "COMPLETED", REJECTED: "REJECTED", REPAID: "REFUNDED", VOID: "CANCELLED" })[status];

export const kindLabel = (kind: CashAccountKind, t: Translations): string => (kind === "CASH" ? t.cashKindCash : t.cashKindNonCash);

/** What an entry is about: its category, or where it came from. */
export const entryTitle = (entry: CashEntry, t: Translations): string => entry.category?.name ?? sourceLabel(entry.source, t);

export const entryPlace = (entry: CashEntry, t: Translations): string =>
  entry.shift ? `${t.cashTill} · ${entry.shift.shiftNumber}` : entry.account.name;

export const entryDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
