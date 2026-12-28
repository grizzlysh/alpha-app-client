import type { JSX } from "react";
import type { OnChangeFn, SortingState } from "@tanstack/react-table";
import { Check, CircleSlash, HandCoins, MoreVertical, ThumbsDown, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { TableLoadingSkeleton } from "@/components/shared/TableLoadingSkeleton";
import { TablePaginationFooter } from "@/components/shared/TablePaginationFooter";
import { TableSortIcon } from "@/components/shared/TableSortIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashEntryAction } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";
import { cn } from "@/utils/cn";
import { entryDate, entryPlace, entryTitle, formatCurrency, statusLabel, statusTone } from "./cashLabels";

interface CashEntryTableProps {
  entries: CashEntry[];
  isLoading: boolean;
  isFiltered: boolean;
  emptyTitle: string;
  emptyDescription: string;
  /** Approve, reject and mark as paid back. */
  canReview: boolean;
  /** Hide the sign and colour when every row goes the same way. */
  plainAmount?: boolean;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  onAction: (entry: CashEntry, action: CashEntryAction) => void;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

const TH = "whitespace-nowrap bg-muted px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground";

export function CashEntryTable({
  entries,
  isLoading,
  isFiltered,
  emptyTitle,
  emptyDescription,
  canReview,
  plainAmount = false,
  sorting,
  onSortingChange,
  onAction,
  ...pagination
}: CashEntryTableProps): JSX.Element {
  const { t } = useLanguage();
  if (isLoading) return <TableLoadingSkeleton />;
  if (entries.length === 0) {
    return (
      <TableEmptyState
        isSearch={isFiltered}
        icon={<HandCoins className="h-8 w-8 text-muted-foreground/40" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  const sorted = (id: string): false | "asc" | "desc" => {
    const s = sorting.find((x) => x.id === id);
    return s ? (s.desc ? "desc" : "asc") : false;
  };
  const sortButton = (id: string, label: string): JSX.Element => (
    <button
      type="button"
      className="group inline-flex items-center gap-1 uppercase tracking-wider"
      onClick={() => {
        const now = sorted(id);
        onSortingChange(now === "desc" ? [] : [{ id, desc: now === "asc" }]);
      }}
    >
      {label}
      <TableSortIcon isSorted={sorted(id)} />
    </button>
  );

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={TH}>{sortButton("occurredAt", t.cashDate)}</th>
              <th className={TH}>{t.cashDescription}</th>
              <th className={cn(TH, "hidden md:table-cell")}>{t.cashPlace}</th>
              <th className={cn(TH, "hidden lg:table-cell")}>{t.cashBy}</th>
              <th className={cn(TH, "text-right")}>{sortButton("amount", t.cashAmount)}</th>
              <th className={cn(TH, "w-12")} />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entries.map((e) => (
              <EntryRow key={e.uuid} entry={e} canReview={canReview} plainAmount={plainAmount} onAction={onAction} />
            ))}
          </tbody>
        </table>
      </div>
      <TablePaginationFooter {...pagination} labels={t} />
    </>
  );
}

interface EntryRowProps {
  entry: CashEntry;
  canReview: boolean;
  plainAmount: boolean;
  onAction: (entry: CashEntry, action: CashEntryAction) => void;
}

function EntryRow({ entry, canReview, plainAmount, onAction }: EntryRowProps): JSX.Element {
  const { t } = useLanguage();
  const isVoid = entry.status === "VOID";
  const reason = entry.voidReason ?? entry.reviewNote;
  const details = [entry.reference, entry.note].filter(Boolean).join(" · ");
  const actions: { key: CashEntryAction; label: string; icon: LucideIcon; shown: boolean }[] = [
    { key: "approve", label: t.cashApprove, icon: Check, shown: canReview && entry.status === "PENDING" },
    { key: "reject", label: t.cashReject, icon: ThumbsDown, shown: canReview && entry.status === "PENDING" },
    { key: "repaid", label: t.cashRepaid, icon: Undo2, shown: canReview && entry.status === "REJECTED" },
    { key: "void", label: t.cashVoid, icon: CircleSlash, shown: entry.canVoid },
  ];
  const shown = actions.filter((a) => a.shown);

  return (
    <tr className="transition-colors hover:bg-accent/40">
      <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{entryDate(entry.occurredAt)}</td>
      <td className="min-w-[180px] px-5 py-3">
        <p className={cn("font-medium text-foreground", isVoid && "line-through opacity-60")}>{entryTitle(entry, t)}</p>
        {details && <p className="break-words text-xs text-muted-foreground">{details}</p>}
        <p className="text-xs text-muted-foreground md:hidden">{entryPlace(entry, t)}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {entry.status !== "APPROVED" && <StatusBadge status={statusTone(entry.status)} label={statusLabel(entry.status, t)} />}
          {!entry.counted && (
            <span title={t.cashNotCountedHint} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
              {t.cashNotCounted}
            </span>
          )}
        </div>
        {reason && (
          <p className="mt-1 text-xs text-muted-foreground">
            {t.cashReason}: {reason}
          </p>
        )}
      </td>
      <td className="hidden px-5 py-3 text-foreground md:table-cell">{entryPlace(entry, t)}</td>
      <td className="hidden px-5 py-3 text-muted-foreground lg:table-cell">{entry.createdBy ?? "—"}</td>
      <td
        className={cn(
          "whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums",
          isVoid ? "text-muted-foreground line-through" : plainAmount ? "text-foreground" : entry.type === "IN" ? "text-success" : "text-destructive"
        )}
      >
        {!plainAmount && (entry.type === "IN" ? "+" : "−")}
        {formatCurrency(entry.amount)}
      </td>
      <td className="px-3 py-3 text-right">
        {shown.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t.toolbarMoreActions}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 rounded-xl">
              {shown.map((a) => (
                <DropdownMenuItem key={a.key} onSelect={() => onAction(entry, a.key)} className="gap-2.5 rounded-lg">
                  <a.icon className="h-4 w-4 text-muted-foreground" />
                  {a.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </td>
    </tr>
  );
}
