import type { DebtList, DebtListParams } from "@/types/debt";
import type { PaymentAdjustment, SettleReason } from "@/types/payment";
import type { PaymentStatus } from "@/types/sale";

/** A credit sale that is (or was) owed, or a debt from before the app. */
export type ReceivableKind = "SALE" | "OLD";

export interface Receivable {
  kind: ReceivableKind;
  uuid: string;
  saleNumber: string | null;
  customerName: string;
  customerPhone: string | null;
  amount: number;
  paidAmount: number;
  adjustmentAmount: number;
  outstanding: number;
  debtDate: string;
  dueDate: string | null;
  paymentStatus: PaymentStatus;
  description: string | null;
}

export interface ReceivablePayment extends PaymentAdjustment {
  uuid: string;
  amount: number;
  paymentMethod: "CASH" | "TRANSFER";
  paymentDate: string;
  description: string | null;
  createdBy: string | null;
  canDelete: boolean;
}

export interface ReceivableDetail extends Receivable {
  customer: { uuid: string; name: string };
  createdBy: string | null;
  payments: ReceivablePayment[];
}

export type ReceivableList = DebtList<Receivable>;
export type ReceivableListParams = DebtListParams<ReceivableKind>;

export interface CreateReceivablePayload {
  customerUuid: string;
  amount: number;
  debtDate: string;
  dueDate?: string;
  description?: string;
}

export interface UpdateReceivablePayload {
  amount?: number;
  debtDate?: string;
  dueDate?: string | null;
  description?: string | null;
}

export interface ReceivablePaymentPayload {
  amount: number;
  settleAs?: SettleReason;
  paymentMethod: "CASH" | "TRANSFER";
  paymentDate: string;
  description?: string;
}
