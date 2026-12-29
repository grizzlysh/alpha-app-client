import type { DebtList, DebtListParams, DebtRow } from "@/types/debt";
import type { PaymentAdjustment, SettleReason } from "@/types/payment";

/** A supplier invoice, or any other debt. */
export type PayableKind = "INVOICE" | "DEBT";

export interface Payable extends DebtRow {
  kind: PayableKind;
  invoiceNumber: string | null;
  /** The distributor or the lender. */
  name: string;
  paidAmount: number;
  adjustmentAmount: number;
}

export interface PayablePayment extends PaymentAdjustment {
  uuid: string;
  amount: number;
  paymentMethod: "CASH" | "TRANSFER";
  paymentDate: string;
  description: string | null;
  createdBy: string | null;
}

export interface PayableDetail extends Payable {
  /** Money that came into the cash book with the debt. */
  received: { amount: number; account: string } | null;
  createdBy: string | null;
  payments: PayablePayment[];
}

export type PayableList = DebtList<Payable>;
export type PayableListParams = DebtListParams<PayableKind>;

export interface CreatePayablePayload {
  lender: string;
  amount: number;
  debtDate: string;
  dueDate?: string;
  description?: string;
  received?: { amount: number; accountUuid: string };
}

export interface UpdatePayablePayload {
  lender?: string;
  amount?: number;
  debtDate?: string;
  dueDate?: string | null;
  description?: string | null;
}

export interface PayablePaymentPayload {
  amount: number;
  settleAs?: SettleReason;
  paymentMethod: "CASH" | "TRANSFER";
  paymentDate: string;
  description?: string;
  accountUuid?: string;
}
