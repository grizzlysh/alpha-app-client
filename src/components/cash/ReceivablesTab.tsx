import type { JSX } from "react";
import { useState } from "react";
import { Eye, Pencil, Trash2, Wallet } from "lucide-react";

import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { getReceivables } from "@/service/receivableService";
import type { DebtStatus } from "@/types/debt";
import type { Receivable } from "@/types/receivable";
import { DebtTable, type DebtAction } from "./DebtTable";
import { ReceivableDeleteModal } from "./ReceivableDeleteModal";
import { ReceivableDetailPanel } from "./ReceivableDetailPanel";
import { ReceivableFormModal } from "./ReceivableFormModal";
import { ReceivablePaymentModal } from "./ReceivablePaymentModal";

/** What customers owe: credit sales and debts from before the app, in one list. */
export function ReceivablesTab({ initialStatus }: { initialStatus: DebtStatus }): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const canManage = can("cash.manage");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ row: Receivable; action: DebtAction } | null>(null);
  const close = (): void => setOpen(null);

  return (
    <>
      <DebtTable
        listKey="receivables"
        fetchList={getReceivables}
        initialStatus={initialStatus}
        kinds={[
          { value: "SALE", label: t.receivableOnlySales },
          { value: "OLD", label: t.receivableExceptSales },
        ]}
        labels={{ name: t.receivableCustomer, search: t.receivableSearch, none: t.receivableNone, noneDesc: t.receivableNoneDesc }}
        nameOf={(r) => r.customerName}
        originOf={(r) => (r.kind === "SALE" ? `${t.cashSourceSale} ${r.saleNumber}` : t.receivableOld)}
        actionsOf={(r) => [
          { key: "detail", label: t.cashDetail, icon: Eye, show: true },
          {
            key: "pay",
            label: t.salePaymentAdd,
            icon: Wallet,
            show: r.paymentStatus !== "PAID" && can(r.kind === "SALE" ? "sales.update" : ["expenses.create", "cash.manage"]),
          },
          { key: "edit", label: t.receivableEdit, icon: Pencil, show: canManage && r.kind === "OLD" },
          { key: "delete", label: t.receivableDelete, icon: Trash2, show: canManage && r.kind === "OLD" },
        ]}
        onAction={(row, action) => setOpen({ row, action })}
        onAdd={canManage ? () => setAdding(true) : undefined}
      />

      {adding && <ReceivableFormModal onClose={() => setAdding(false)} />}
      {open?.action === "detail" && (
        <ReceivableDetailPanel
          receivable={open.row}
          onPay={(row) => setOpen({ row, action: "pay" })}
          onEdit={canManage ? (row) => setOpen({ row, action: "edit" }) : undefined}
          onClose={close}
        />
      )}
      {open?.action === "pay" && <ReceivablePaymentModal receivable={open.row} onClose={close} />}
      {open?.action === "edit" && <ReceivableFormModal receivable={open.row} onClose={close} />}
      {open?.action === "delete" && <ReceivableDeleteModal receivable={open.row} onClose={close} />}
    </>
  );
}
