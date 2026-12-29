import type { JSX } from "react";
import { Trash2 } from "lucide-react";

import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { deletePayable } from "@/service/payableService";
import type { Payable } from "@/types/payable";
import { CashDialog } from "./CashDialog";
import { formatCurrency } from "./cashLabels";

interface PayableDeleteModalProps {
  payable: Payable;
  onClose: () => void;
}

export function PayableDeleteModal({ payable, onClose }: PayableDeleteModalProps): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation(() => deletePayable(payable.uuid), { onDone: onClose, successKey: "payableDeleted" });
  return (
    <CashDialog
      icon={Trash2}
      title={t.payableDelete}
      description={t.payableDeleteDesc}
      isPending={mutation.isPending}
      submitLabel={t.deleteConfirm}
      destructive
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate(undefined);
      }}
      onClose={onClose}
    >
      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm">
        <span className="name-case min-w-0 truncate text-foreground">{payable.name}</span>
        <span className="font-semibold tabular-nums text-foreground">{formatCurrency(payable.amount)}</span>
      </div>
    </CashDialog>
  );
}
