import { Check, CircleSlash, ThumbsDown, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Translations } from "@/configs/i18n";
import type { CashEntryAction } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";

interface EntryActionItem {
  key: CashEntryAction;
  label: string;
  icon: LucideIcon;
}

/** What this user may do with an entry now, in menu order. */
export function entryActions(entry: CashEntry, canReview: boolean, t: Translations): EntryActionItem[] {
  const items: (EntryActionItem | false)[] = [
    canReview && entry.status === "PENDING" && { key: "approve", label: t.cashApprove, icon: Check },
    canReview && entry.status === "PENDING" && entry.type === "OUT" && { key: "reject", label: t.cashReject, icon: ThumbsDown },
    canReview && entry.status === "REJECTED" && { key: "repaid", label: t.cashRepaid, icon: Undo2 },
    entry.canVoid && { key: "void", label: t.cashVoid, icon: CircleSlash },
  ];
  return items.filter((i): i is EntryActionItem => !!i);
}
