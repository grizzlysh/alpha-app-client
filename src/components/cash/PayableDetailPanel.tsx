import type { JSX } from "react";
import { useQuery } from "@tanstack/react-query";
import { HandCoins, Pencil, Wallet } from "lucide-react";

import { InvoiceDetailPanel } from "@/components/invoices/InvoiceDetailPanel";
import { getSalePaymentStatusLabel } from "@/components/sales/salesUtils";
import { DetailModal, InfoPair } from "@/components/shared/DetailModal";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CASH_KEY } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { getInvoice } from "@/service/invoiceService";
import { deletePayablePayment, getPayable } from "@/service/payableService";
import type { Payable } from "@/types/payable";
import { cn } from "@/utils/cn";
import { entryDate, formatCurrency } from "./cashLabels";
import { DebtPaymentHistory } from "./DebtPaymentHistory";
import { isOverdue } from "./receivableUtils";

interface PayableDetailPanelProps {
  payable: Payable;
  /** Both get the debt as it is now: a payment may have been deleted here. */
  onPay: (payable: Payable) => void;
  onEdit?: (payable: Payable) => void;
  onClose: () => void;
}

/** An invoice opens as the invoice it is; another debt with its payments. */
export function PayableDetailPanel(props: PayableDetailPanelProps): JSX.Element | null {
  return props.payable.kind === "INVOICE" ? <InvoiceDebt {...props} /> : <OtherDebt {...props} />;
}

function InvoiceDebt({ payable, onClose }: PayableDetailPanelProps): JSX.Element | null {
  const { t } = useLanguage();
  const { data: invoice } = useQuery({
    queryKey: ["invoice", payable.uuid],
    queryFn: () => getInvoice(payable.uuid),
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  return invoice ? <InvoiceDetailPanel invoice={invoice} t={t} onClose={onClose} /> : null;
}

function OtherDebt({ payable, onPay, onEdit, onClose }: PayableDetailPanelProps): JSX.Element {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const { data } = useQuery({
    queryKey: [CASH_KEY, "payable", payable.uuid],
    queryFn: () => getPayable(payable.uuid),
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  const p = data ?? payable;

  return (
    <DetailModal
      icon={<HandCoins className="h-4 w-4 text-primary" />}
      title={t.payableDetailTitle}
      onClose={onClose}
      actions={[
        { label: t.payableEdit, icon: <Pencil className="h-4 w-4" />, variant: "outline", onClick: onEdit && (() => onEdit(p)) },
        { label: t.salePaymentAdd, icon: <Wallet className="h-4 w-4" />, hidden: p.paymentStatus === "PAID" || !canManage, onClick: () => onPay(p) },
      ]}
    >
      <div className="space-y-1 px-5 py-6 text-center">
        <p className="name-case text-sm text-muted-foreground">{p.name}</p>
        <p className="text-2xl font-bold tabular-nums text-foreground">{formatCurrency(p.outstanding)}</p>
        <StatusBadge status={p.paymentStatus} label={getSalePaymentStatusLabel(p.paymentStatus, t)} />
      </div>
      <div className="mx-5 divide-y divide-border border-t border-border">
        <InfoPair label={t.payableAmount} value={formatCurrency(p.amount)} />
        <InfoPair label={t.salePaidAmount} value={formatCurrency(p.paidAmount)} />
        {Math.abs(p.adjustmentAmount) >= 1 && (
          <InfoPair label={p.adjustmentAmount < 0 ? t.paymentOverTotal : t.paymentDifference} value={formatCurrency(Math.abs(p.adjustmentAmount))} />
        )}
        {data?.received && <InfoPair label={t.payableReceivedLabel} value={`${formatCurrency(data.received.amount)} · ${data.received.account}`} />}
        <InfoPair label={t.receivableDate} value={entryDate(p.debtDate)} />
        <InfoPair label={t.receivableDue} value={p.dueDate ? entryDate(p.dueDate) : null} valueClassName={cn(isOverdue(p) && "text-destructive")} />
        <InfoPair label={t.cashNote} value={p.description} />
        <InfoPair label={t.cashBy} value={data?.createdBy} />
      </div>
      <DebtPaymentHistory
        payments={data?.payments ?? []}
        canDelete={() => canManage}
        deleteDescription={t.payablePaymentDeleteDesc}
        onDelete={(payment) => deletePayablePayment(payable.uuid, payment.uuid)}
      />
    </DetailModal>
  );
}
