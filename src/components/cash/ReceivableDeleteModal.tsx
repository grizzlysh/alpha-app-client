import type { JSX } from "react";
import { Trash2 } from "lucide-react";

import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { deleteReceivable } from "@/service/receivableService";
import type { Receivable } from "@/types/receivable";
import { CashDialog } from "./CashDialog";
import { formatCurrency } from "./cashLabels";

interface ReceivableDeleteModalProps {
  receivable: Receivable;
  onClose: () => void;
}

export function ReceivableDeleteModal({ receivable, onClose }: ReceivableDeleteModalProps): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation(() => deleteReceivable(receivable.uuid), { onDone: onClose, successKey: "receivableDeleted" });
  return (
    <CashDialog
      icon={Trash2}
      title={t.receivableDelete}
      description={t.receivableDeleteDesc}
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
        <span className="name-case min-w-0 truncate text-foreground">{receivable.customerName}</span>
        <span className="font-semibold tabular-nums text-foreground">{formatCurrency(receivable.amount)}</span>
      </div>
    </CashDialog>
  );
}
