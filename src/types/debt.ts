import type { PaymentStatus } from "@/types/sale";

/** What the lists of receivables and of debts have in common. */
export interface DebtRow {
  uuid: string;
  amount: number;
  outstanding: number;
  debtDate: string;
  dueDate: string | null;
  paymentStatus: PaymentStatus;
  description: string | null;
}

export type DebtStatus = "OPEN" | "OVERDUE" | "PAID";
export type DebtSortKey = "debtDate" | "dueDate" | "name" | "outstanding";

export interface DebtList<T extends DebtRow> {
  data: T[];
  /** Everything still owed that matches the filters, not just this page. */
  totalOutstanding: number;
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface DebtListParams<K extends string> {
  search?: string;
  status?: DebtStatus;
  /** Where the debt comes from; omitted = everything. */
  kind?: K;
  sortBy?: DebtSortKey;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}
