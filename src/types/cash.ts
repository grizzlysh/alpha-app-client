export type CashAccountKind = "CASH" | "NON_CASH";
export type CashEntryType = "IN" | "OUT";
export type CashEntrySource =
  | "SALE"
  | "DEBT_PAYMENT"
  | "REFUND"
  | "INVOICE"
  | "MANUAL"
  | "TRANSFER"
  | "SHIFT_DIFFERENCE"
  | "REPAYMENT"
  | "LOAN"
  | "LOAN_PAYMENT";
export type CashEntryStatus = "PENDING" | "APPROVED" | "REJECTED" | "REPAID" | "VOID";

export interface CashAccountOption {
  uuid: string;
  name: string;
  kind: CashAccountKind;
  isDefault: boolean;
}

export interface CashAccount extends CashAccountOption {
  isActive: boolean;
  openingBalance: number;
  /** Null until the opening balance is filled in. */
  openingAt: string | null;
  balance: number;
  /** Part of the balance that sits in the tills of open shifts. */
  inTills: number;
}

export interface CashSources {
  accounts: CashAccountOption[];
  tills: { shiftUuid: string; cashier: string; isMine: boolean }[];
  shiftEnabled: boolean;
}

export interface CashCategory {
  uuid: string;
  name: string;
  type: CashEntryType;
  reminderDay: number | null;
  /** Hidden from staff without cash.manage. */
  managerOnly: boolean;
  isActive: boolean;
}

export interface CashEntry {
  uuid: string;
  type: CashEntryType;
  source: CashEntrySource;
  status: CashEntryStatus;
  amount: number;
  occurredAt: string;
  note: string | null;
  account: { uuid: string; name: string; kind: CashAccountKind };
  category: { uuid: string; name: string } | null;
  shift: { uuid: string; shiftNumber: string } | null;
  /** Number of the sale or invoice behind it, or the other party of a debt. */
  reference: string | null;
  /** False when it predates the opening balance. */
  counted: boolean;
  canVoid: boolean;
  reviewNote: string | null;
  reviewedBy: string | null;
  voidReason: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface CashEntryListParams {
  search?: string;
  type?: CashEntryType;
  source?: CashEntrySource;
  status?: CashEntryStatus;
  accountUuid?: string;
  categoryUuid?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "occurredAt" | "amount";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface CashSummaryParams {
  dateFrom?: string;
  dateTo?: string;
  accountUuid?: string;
}

export interface CashSummary {
  openingBalance: number;
  totalIn: number;
  totalOut: number;
  closingBalance: number;
  breakdown: { type: CashEntryType; source: CashEntrySource; category: string | null; amount: number }[];
}

export interface CashPosition {
  cash: number;
  nonCash: number;
  receivables: number;
  /** Unpaid supplier invoices. */
  payables: number;
  /** Other debts. */
  debts: number;
  stockValue: number;
  expiredStockValue: number;
}

export interface CreateCashEntryPayload {
  type: CashEntryType;
  categoryUuid: string;
  amount: number;
  date?: string;
  note?: string;
  accountUuid?: string;
  shiftUuid?: string;
}

export interface CreateCashTransferPayload {
  fromUuid: string;
  toUuid: string;
  amount: number;
  date?: string;
  note?: string;
}

export interface CreateCashAccountPayload {
  name: string;
  kind: CashAccountKind;
  openingBalance: number;
}

export interface UpdateCashAccountPayload {
  name?: string;
  isActive?: boolean;
  isDefault?: true;
}

export interface CreateCashCategoryPayload {
  name: string;
  type: CashEntryType;
  reminderDay: number | null;
  managerOnly: boolean;
}

export interface UpdateCashCategoryPayload {
  name?: string;
  isActive?: boolean;
  reminderDay?: number | null;
  managerOnly?: boolean;
}
