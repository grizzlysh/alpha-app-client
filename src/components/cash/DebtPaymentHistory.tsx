import type { JSX } from "react";
import { useState } from "react";
import { Trash2 } from "lucide-react";

import { getPaymentMethodLabel } from "@/components/sales/salesUtils";
import { AdjustmentNote } from "@/components/shared/AdjustmentNote";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import type { ApiResponse } from "@/types/api";
import type { PayablePayment } from "@/types/payable";
import type { ReceivablePayment } from "@/types/receivable";
import { CashDialog } from "./CashDialog";
import { entryDate, formatCurrency } from "./cashLabels";

type DebtPayment = PayablePayment | ReceivablePayment;

interface DebtPaymentHistoryProps<T extends DebtPayment> {
  payments: T[];
  canDelete: (payment: T) => boolean;
  /** What deleting a payment does to the money. */
  deleteDescription: string;
  onDelete: (payment: T) => Promise<ApiResponse<unknown>>;
}

/** The payments on a debt that is neither an invoice nor a sale. */
export function DebtPaymentHistory<T extends DebtPayment>({ payments, canDelete, deleteDescription, onDelete }: DebtPaymentHistoryProps<T>): JSX.Element {
  const { t } = useLanguage();
  const [deleting, setDeleting] = useState<T | null>(null);
  return (
    <div className="px-5 py-5">
      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.salePaymentHistorySection}</p>
      {payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.invoicePaymentNoHistory}</p>
      ) : (
        <ul className="space-y-1.5">
          {payments.map((p) => (
            <li key={p.uuid} className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium tabular-nums text-foreground">{formatCurrency(p.amount)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[entryDate(p.paymentDate), p.amount > 0 && getPaymentMethodLabel(p.paymentMethod, t), p.createdBy].filter(Boolean).join(" · ")}
                </p>
                <AdjustmentNote {...p} />
                {p.description && <p className="mt-0.5 break-words text-xs text-muted-foreground">{p.description}</p>}
              </div>
              {canDelete(p) && (
                <button
                  type="button"
                  aria-label={t.invoicePaymentDeleteTitle}
                  onClick={() => setDeleting(p)}
                  className="shrink-0 rounded-lg p-1 text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <PaymentDelete payment={deleting} description={deleteDescription} onDelete={() => onDelete(deleting)} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}

interface PaymentDeleteProps {
  payment: DebtPayment;
  description: string;
  onDelete: () => Promise<ApiResponse<unknown>>;
  onClose: () => void;
}

function PaymentDelete({ payment, description, onDelete, onClose }: PaymentDeleteProps): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation(onDelete, { onDone: onClose, successKey: "invoicePaymentDeleteSuccess" });
  return (
    <CashDialog
      icon={Trash2}
      title={t.invoicePaymentDeleteTitle}
      description={description}
      isPending={mutation.isPending}
      submitLabel={t.deleteConfirm}
      destructive
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate(undefined);
      }}
      onClose={onClose}
    >
      <div className="flex items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-sm">
        <span className="text-foreground">{entryDate(payment.paymentDate)}</span>
        <span className="font-semibold tabular-nums text-foreground">{formatCurrency(payment.amount)}</span>
      </div>
    </CashDialog>
  );
}
