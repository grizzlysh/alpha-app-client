import type { JSX } from "react";
import { HandCoins } from "lucide-react";

import { DetailModal, InfoPair } from "@/components/shared/DetailModal";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashEntryAction } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";
import { cn } from "@/utils/cn";
import { entryActions } from "./cashEntryActions";
import { entryDate, entryPlace, entryTitle, formatCurrency, sourceLabel, statusLabel, statusTone } from "./cashLabels";

/** An entry's status; "—" for the ones the app records by itself, which nobody reviews. */
export function CashEntryStatusBadge({ entry }: { entry: CashEntry }): JSX.Element {
  const { t } = useLanguage();
  if (entry.status === "APPROVED" && entry.source !== "MANUAL") return <span className="text-muted-foreground">—</span>;
  return <StatusBadge status={statusTone(entry.status)} label={statusLabel(entry.status, t)} />;
}

interface CashEntryDetailProps {
  entry: CashEntry;
  canReview: boolean;
  onAction: (entry: CashEntry, action: CashEntryAction) => void;
  onClose: () => void;
}

/** Everything about one entry, with the same actions as its row. */
export function CashEntryDetail({ entry, canReview, onAction, onClose }: CashEntryDetailProps): JSX.Element {
  const { t } = useLanguage();
  const recordedAt = new Date(entry.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
  return (
    <DetailModal
      icon={<HandCoins className="h-4 w-4 text-primary" />}
      title={t.cashDetailTitle}
      onClose={onClose}
      actions={entryActions(entry, canReview, t).map((a) => ({
        label: a.label,
        icon: <a.icon className="h-4 w-4" />,
        onClick: () => onAction(entry, a.key),
      }))}
    >
      <div className="space-y-1 px-5 py-6 text-center">
        <p className="text-sm text-muted-foreground">{entryTitle(entry, t)}</p>
        <p
          className={cn(
            "text-2xl font-bold tabular-nums",
            entry.status === "VOID" ? "text-muted-foreground line-through" : entry.type === "IN" ? "text-success" : "text-destructive"
          )}
        >
          {entry.type === "IN" ? "+" : "−"}
          {formatCurrency(entry.amount)}
        </p>
      </div>
      <div className="mx-5 divide-y divide-border border-t border-border">
        <InfoPair label={t.cashStatus}>
          <CashEntryStatusBadge entry={entry} />
        </InfoPair>
        <InfoPair label={t.cashDate} value={entryDate(entry.occurredAt)} />
        <InfoPair label={t.cashKind} value={sourceLabel(entry.source, t)} />
        <InfoPair label={t.cashPlace} value={entryPlace(entry, t)} />
        {entry.reference && <InfoPair label={t.cashReference} value={entry.reference} />}
        <InfoPair label={t.cashNote} value={entry.note} />
        <InfoPair label={t.cashBy} value={entry.createdBy} />
        <InfoPair label={t.cashRecordedAt} value={recordedAt} />
        {entry.reviewedBy && <InfoPair label={t.cashReviewedBy} value={entry.reviewedBy} />}
        {(entry.reviewNote || entry.voidReason) && <InfoPair label={t.cashReason} value={entry.voidReason ?? entry.reviewNote} />}
      </div>
      {!entry.counted && (
        <p className="mx-5 mt-4 rounded-xl bg-muted px-3 py-2.5 text-sm text-muted-foreground">{t.cashNotCountedHint}</p>
      )}
    </DetailModal>
  );
}
