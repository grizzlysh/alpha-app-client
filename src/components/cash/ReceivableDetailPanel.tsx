import type { JSX } from "react";
import { useQuery } from "@tanstack/react-query";
import { HandCoins, Pencil, Wallet } from "lucide-react";

import { SaleDetailPanel } from "@/components/sales/SaleDetailPanel";
import { getSalePaymentStatusLabel } from "@/components/sales/salesUtils";
import { DetailModal, InfoPair } from "@/components/shared/DetailModal";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CASH_KEY } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { deleteReceivablePayment, getReceivable } from "@/service/receivableService";
import { getSale } from "@/service/saleService";
import type { Receivable } from "@/types/receivable";
import { cn } from "@/utils/cn";
import { entryDate, formatCurrency } from "./cashLabels";
import { DebtPaymentHistory } from "./DebtPaymentHistory";
import { isOverdue } from "./receivableUtils";

interface ReceivableDetailPanelProps {
  receivable: Receivable;
  /** Both get the debt as it is now: a payment may have been deleted here. */
  onPay: (receivable: Receivable) => void;
  onEdit?: (receivable: Receivable) => void;
  onClose: () => void;
}

/** A credit sale opens as the sale it is; an old debt with its payments. */
export function ReceivableDetailPanel(props: ReceivableDetailPanelProps): JSX.Element | null {
  return props.receivable.kind === "SALE" ? <SaleDebt {...props} /> : <OldDebt {...props} />;
}

function SaleDebt({ receivable, onPay, onClose }: ReceivableDetailPanelProps): JSX.Element | null {
  const { t } = useLanguage();
  const can = useCan();
  const { data: sale } = useQuery({
    queryKey: ["sale", receivable.uuid],
    queryFn: () => getSale(receivable.uuid),
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  if (!sale) return null;
  return <SaleDetailPanel sale={sale} t={t} onClose={onClose} onAddPayment={can("sales.update") ? () => onPay(receivable) : undefined} />;
}

function OldDebt({ receivable, onPay, onEdit, onClose }: ReceivableDetailPanelProps): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const { data } = useQuery({
    queryKey: [CASH_KEY, "receivable", receivable.uuid],
    queryFn: () => getReceivable(receivable.uuid),
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  const r = data ?? receivable;
  const isPaid = r.paymentStatus === "PAID";

  return (
    <DetailModal
      icon={<HandCoins className="h-4 w-4 text-primary" />}
      title={t.receivableDetailTitle}
      onClose={onClose}
      actions={[
        { label: t.receivableEdit, icon: <Pencil className="h-4 w-4" />, variant: "outline", onClick: onEdit && (() => onEdit(r)) },
        {
          label: t.salePaymentAdd,
          icon: <Wallet className="h-4 w-4" />,
          hidden: isPaid || !can(["expenses.create", "cash.manage"]),
          onClick: () => onPay(r),
        },
      ]}
    >
      <div className="space-y-1 px-5 py-6 text-center">
        <p className="name-case text-sm text-muted-foreground">{r.customerName}</p>
        <p className="text-2xl font-bold tabular-nums text-foreground">{formatCurrency(r.outstanding)}</p>
        <StatusBadge status={r.paymentStatus} label={getSalePaymentStatusLabel(r.paymentStatus, t)} />
      </div>
      <div className="mx-5 divide-y divide-border border-t border-border">
        <InfoPair label={t.receivableAmount} value={formatCurrency(r.amount)} />
        <InfoPair label={t.salePaidAmount} value={formatCurrency(r.paidAmount)} />
        {Math.abs(r.adjustmentAmount) >= 1 && (
          <InfoPair label={t.paymentDifference} value={formatCurrency(r.adjustmentAmount)} />
        )}
        <InfoPair label={t.receivableDate} value={entryDate(r.debtDate)} />
        <InfoPair label={t.receivableDue} value={r.dueDate ? entryDate(r.dueDate) : null} valueClassName={cn(isOverdue(r) && "text-destructive")} />
        <InfoPair label={t.receivablePhone} value={r.customerPhone} />
        <InfoPair label={t.cashNote} value={r.description} />
        <InfoPair label={t.cashBy} value={data?.createdBy} />
      </div>
      <DebtPaymentHistory
        payments={data?.payments ?? []}
        canDelete={(p) => p.canDelete && can(["expenses.create", "cash.manage"])}
        deleteDescription={t.receivablePaymentDeleteDesc}
        onDelete={(p) => deleteReceivablePayment(receivable.uuid, p.uuid)}
      />
    </DetailModal>
  );
}
