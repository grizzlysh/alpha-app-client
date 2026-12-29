import type { JSX } from "react";
import { useState } from "react";
import { CircleSlash, ThumbsDown } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { changeCashEntry } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";
import { CashDialog, CashField } from "./CashDialog";
import { entryTitle, formatCurrency } from "./cashLabels";

interface CashReasonModalProps {
  entry: CashEntry;
  action: "reject" | "void";
  onClose: () => void;
}

/** Rejects or cancels an entry; both need a reason. */
export function CashReasonModal({ entry, action, onClose }: CashReasonModalProps): JSX.Element {
  const { t } = useLanguage();
  const [reason, setReason] = useState("");
  const mutation = useCashMutation((value: string) => changeCashEntry(entry.uuid, action, value), { onDone: onClose });
  const isReject = action === "reject";

  return (
    <CashDialog
      icon={isReject ? ThumbsDown : CircleSlash}
      title={isReject ? t.cashRejectTitle : t.cashVoidTitle}
      description={isReject ? t.cashRejectDesc : t.cashVoidDesc}
      isPending={mutation.isPending}
      submitLabel={isReject ? t.cashReject : t.cashVoid}
      submitDisabled={!reason.trim()}
      destructive
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate(reason.trim());
      }}
      onClose={onClose}
    >
      <div className="flex items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-sm">
        <span className="min-w-0 truncate text-foreground">{entryTitle(entry, t)}</span>
        <span className="font-semibold tabular-nums text-foreground">{formatCurrency(entry.amount)}</span>
      </div>
      <CashField id="cash-reason" label={t.cashReason}>
        <Textarea id="cash-reason" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-xl" />
      </CashField>
    </CashDialog>
  );
}
