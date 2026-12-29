import type { JSX } from "react";
import { useState } from "react";
import { Eye, Pencil, Trash2, Wallet } from "lucide-react";

import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { getPayables } from "@/service/payableService";
import type { DebtStatus } from "@/types/debt";
import type { Payable } from "@/types/payable";
import { DebtTable, type DebtAction } from "./DebtTable";
import { PayableDeleteModal } from "./PayableDeleteModal";
import { PayableDetailPanel } from "./PayableDetailPanel";
import { PayableFormModal } from "./PayableFormModal";
import { PayablePaymentModal } from "./PayablePaymentModal";

/** What the pharmacy owes: supplier invoices and other debts, in one list. */
export function PayablesTab({ initialStatus }: { initialStatus: DebtStatus }): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const canManage = can("cash.manage");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ row: Payable; action: DebtAction } | null>(null);
  const close = (): void => setOpen(null);

  return (
    <>
      <DebtTable
        listKey="payables"
        fetchList={getPayables}
        initialStatus={initialStatus}
        kinds={[
          { value: "INVOICE", label: t.payableOnlyInvoices },
          { value: "DEBT", label: t.payableExceptInvoices },
        ]}
        labels={{ name: t.payableName, search: t.payableSearch, none: t.payableNone, noneDesc: t.payableNoneDesc }}
        nameOf={(r) => r.name}
        originOf={(r) => (r.kind === "INVOICE" ? `${t.payableInvoice} ${r.invoiceNumber?.toUpperCase()}` : t.payableOther)}
        actionsOf={(r) => [
          { key: "detail", label: t.cashDetail, icon: Eye, show: true },
          { key: "pay", label: t.salePaymentAdd, icon: Wallet, show: r.paymentStatus !== "PAID" && can(r.kind === "INVOICE" ? "invoices.update" : "cash.manage") },
          { key: "edit", label: t.payableEdit, icon: Pencil, show: canManage && r.kind === "DEBT" },
          { key: "delete", label: t.payableDelete, icon: Trash2, show: canManage && r.kind === "DEBT" },
        ]}
        onAction={(row, action) => setOpen({ row, action })}
        onAdd={canManage ? () => setAdding(true) : undefined}
      />

      {adding && <PayableFormModal onClose={() => setAdding(false)} />}
      {open?.action === "detail" && (
        <PayableDetailPanel
          payable={open.row}
          onPay={(row) => setOpen({ row, action: "pay" })}
          onEdit={canManage ? (row) => setOpen({ row, action: "edit" }) : undefined}
          onClose={close}
        />
      )}
      {open?.action === "pay" && <PayablePaymentModal payable={open.row} onClose={close} />}
      {open?.action === "edit" && <PayableFormModal payable={open.row} onClose={close} />}
      {open?.action === "delete" && <PayableDeleteModal payable={open.row} onClose={close} />}
    </>
  );
}
