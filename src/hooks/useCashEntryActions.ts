import { useState } from "react";

import { useCashMutation } from "@/hooks/useCashMutation";
import { changeCashEntry, type CashEntryAction } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";

interface PendingReason {
  entry: CashEntry;
  action: "reject" | "void";
}

interface UseCashEntryActionsReturn {
  onAction: (entry: CashEntry, action: CashEntryAction) => void;
  /** Set while an action waits for its reason (show CashReasonModal). */
  asking: PendingReason | null;
  closeAsking: () => void;
}

/** Row actions of a cash entry: some run at once, some ask for a reason first. */
export function useCashEntryActions(): UseCashEntryActionsReturn {
  const [asking, setAsking] = useState<PendingReason | null>(null);
  const mutation = useCashMutation((v: { uuid: string; action: CashEntryAction }) => changeCashEntry(v.uuid, v.action));
  return {
    asking,
    closeAsking: () => setAsking(null),
    onAction: (entry, action) => {
      if (action === "reject" || action === "void") setAsking({ entry, action });
      else if (!mutation.isPending) mutation.mutate({ uuid: entry.uuid, action });
    },
  };
}
