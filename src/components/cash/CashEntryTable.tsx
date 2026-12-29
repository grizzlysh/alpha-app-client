import type { JSX } from "react";
import { useState } from "react";
import type { OnChangeFn, SortingState } from "@tanstack/react-table";
import { Eye, HandCoins, MoreVertical } from "lucide-react";

import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { TableLoadingSkeleton } from "@/components/shared/TableLoadingSkeleton";
import { TablePaginationFooter } from "@/components/shared/TablePaginationFooter";
import { TableSortIcon } from "@/components/shared/TableSortIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashEntryAction } from "@/service/cashService";
import type { CashEntry } from "@/types/cash";
import { cn } from "@/utils/cn";
import { CashEntryDetail, CashEntryStatusBadge } from "./CashEntryDetail";
import { entryActions } from "./cashEntryActions";
import { entryDate, entryTitle, formatCurrency } from "./cashLabels";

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
  const [openUuid, setOpenUuid] = useState<string | null>(null);
  // Looked up by id, so the panel follows the entry when it is reviewed.
  const opened = entries.find((e) => e.uuid === openUuid);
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
              <th className={cn(TH, "w-full")}>{t.cashDescription}</th>
              <th className={cn(TH, "hidden md:table-cell")}>{t.cashPlace}</th>
              <th className={cn(TH, "hidden lg:table-cell")}>{t.cashBy}</th>
              <th className={cn(TH, "hidden sm:table-cell")}>{t.cashStatus}</th>
              <th className={cn(TH, "text-right")}>{sortButton("amount", t.cashAmount)}</th>
              <th className={cn(TH, "w-12")} />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entries.map((e) => (
              <EntryRow key={e.uuid} entry={e} canReview={canReview} plainAmount={plainAmount} onOpen={() => setOpenUuid(e.uuid)} onAction={onAction} />
            ))}
          </tbody>
        </table>
      </div>
      <TablePaginationFooter {...pagination} labels={t} />
      {opened && <CashEntryDetail entry={opened} canReview={canReview} onAction={onAction} onClose={() => setOpenUuid(null)} />}
    </>
  );
}

interface EntryRowProps {
  entry: CashEntry;
  canReview: boolean;
  plainAmount: boolean;
  onOpen: () => void;
  onAction: (entry: CashEntry, action: CashEntryAction) => void;
}

/** One line per entry, so every row is equally tall; the rest is in the detail panel. */
function EntryRow({ entry, canReview, plainAmount, onOpen, onAction }: EntryRowProps): JSX.Element {
  const { t } = useLanguage();
  const isVoid = entry.status === "VOID";
  const extra = [entry.reference, entry.note].filter(Boolean).join(" · ");

  return (
    <tr className="h-12 cursor-pointer transition-colors hover:bg-accent/40" onClick={onOpen}>
      <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{entryDate(entry.occurredAt)}</td>
      <td className="max-w-0 truncate px-5 py-3 text-muted-foreground">
        <span className={cn("font-medium text-foreground", isVoid && "line-through opacity-60")}>{entryTitle(entry, t)}</span>
        {extra && ` · ${extra}`}
      </td>
      <td className="hidden whitespace-nowrap px-5 py-3 text-foreground md:table-cell">{entry.shift ? t.cashTill : entry.account.name}</td>
      <td className="hidden max-w-40 truncate px-5 py-3 text-muted-foreground lg:table-cell">{entry.createdBy ?? "—"}</td>
      <td className="hidden whitespace-nowrap px-5 py-3 sm:table-cell">
        <CashEntryStatusBadge entry={entry} />
      </td>
      <td
        className={cn(
          "whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums",
          isVoid ? "text-muted-foreground line-through" : plainAmount ? "text-foreground" : entry.type === "IN" ? "text-success" : "text-destructive"
        )}
      >
        {!plainAmount && (entry.type === "IN" ? "+" : "−")}
        {formatCurrency(entry.amount)}
      </td>
      <td className="px-3 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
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
            <DropdownMenuItem onSelect={onOpen} className="gap-2.5 rounded-lg">
              <Eye className="h-4 w-4 text-muted-foreground" />
              {t.cashDetail}
            </DropdownMenuItem>
            {entryActions(entry, canReview, t).map((a) => (
              <DropdownMenuItem key={a.key} onSelect={() => onAction(entry, a.key)} className="gap-2.5 rounded-lg">
                <a.icon className="h-4 w-4 text-muted-foreground" />
                {a.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}
