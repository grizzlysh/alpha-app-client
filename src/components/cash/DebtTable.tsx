import type { JSX } from "react";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { HandCoins, MoreVertical, Plus, type LucideIcon } from "lucide-react";
import { useSelector } from "react-redux";

import { SearchInput } from "@/components/shared/SearchInput";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { TableLoadingSkeleton } from "@/components/shared/TableLoadingSkeleton";
import { TablePaginationFooter } from "@/components/shared/TablePaginationFooter";
import { TableSortIcon } from "@/components/shared/TableSortIcon";
import { getSalePaymentStatusLabel } from "@/components/sales/salesUtils";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CASH_KEY } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { useTablePageState } from "@/hooks/useTablePageState";
import { useTableSorting } from "@/hooks/useTableSorting";
import type { RootState } from "@/store";
import type { ApiResponse } from "@/types/api";
import type { DebtList, DebtListParams, DebtRow, DebtSortKey, DebtStatus } from "@/types/debt";
import { cn } from "@/utils/cn";
import { entryDate, formatCurrency } from "./cashLabels";
import { isOverdue } from "./receivableUtils";

export type DebtAction = "detail" | "pay" | "edit" | "delete";

const TH = "whitespace-nowrap bg-muted px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground";
const ALL = "ALL";

interface DebtTableProps<T extends DebtRow, K extends string> {
  /** Part of the query key, and what the list holds. */
  listKey: "receivables" | "payables";
  fetchList: (params: DebtListParams<K>) => Promise<ApiResponse<DebtList<T>>>;
  initialStatus: DebtStatus;
  /** The origin filter, besides "all". */
  kinds: { value: K; label: string }[];
  labels: { name: string; search: string; none: string; noneDesc: string };
  nameOf: (row: T) => string;
  /** Shown after the name: where the debt comes from. */
  originOf: (row: T) => string;
  actionsOf: (row: T) => { key: DebtAction; label: string; icon: LucideIcon; show: boolean }[];
  onAction: (row: T, action: DebtAction) => void;
  onAdd?: () => void;
}

/** The list of what is owed, to the pharmacy or by it. The total follows the filters. */
export function DebtTable<T extends DebtRow, K extends string>({
  listKey,
  fetchList,
  initialStatus,
  kinds,
  labels,
  nameOf,
  originOf,
  actionsOf,
  onAction,
  onAdd,
}: DebtTableProps<T, K>): JSX.Element {
  const { t } = useLanguage();
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const { searchInput, debouncedSearch, page, setPage, limit, handleLimitChange, handleSearchChange } = useTablePageState();
  const { sorting, onSortingChange, sortParams } = useTableSorting(["debtDate", "name", "dueDate", "outstanding"] as const, () => setPage(1));
  const [status, setStatus] = useState<DebtStatus>(initialStatus);
  const [kind, setKind] = useState<K | undefined>();

  const params: DebtListParams<K> = { ...sortParams, status, kind, search: debouncedSearch || undefined, page, limit };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [CASH_KEY, listKey, pharmacyUuid, params],
    queryFn: () => fetchList(params),
    placeholderData: keepPreviousData,
    staleTime: 0, // sales, invoices and their payments change it from other pages
    select: (res) => res.data ?? undefined,
  });
  const rows = data?.data ?? [];

  const sortable = (id: DebtSortKey, label: string): JSX.Element => {
    const current = sorting.find((s) => s.id === id);
    const direction = current ? (current.desc ? "desc" : "asc") : false;
    return (
      <button
        type="button"
        className="group inline-flex items-center gap-1 uppercase tracking-wider"
        onClick={() => onSortingChange(direction === "desc" ? [] : [{ id, desc: direction === "asc" }])}
      >
        {label}
        <TableSortIcon isSorted={direction} />
      </button>
    );
  };

  return (
    <>
      <div className="border-b border-border md:overflow-x-auto">
        <div className="table-toolbar">
          <Combobox
            value={status}
            onValueChange={(v) => {
              setStatus((v || "OPEN") as DebtStatus);
              setPage(1);
            }}
            options={[
              { value: "OPEN", label: t.receivableStatusOpen },
              { value: "OVERDUE", label: t.receivableStatusOverdue },
              { value: "PAID", label: t.salePaymentStatusPaid },
            ]}
            className="shrink-0 rounded-xl md:w-[12rem]"
          />
          <Combobox
            value={kind ?? ALL}
            onValueChange={(v) => {
              setKind(kinds.find((k) => k.value === v)?.value);
              setPage(1);
            }}
            options={[{ value: ALL, label: t.debtOriginAll }, ...kinds]}
            className="shrink-0 rounded-xl md:w-[12rem]"
          />
          <SearchInput value={searchInput} onChange={handleSearchChange} placeholder={labels.search} isFetching={isFetching && !isLoading} />
          {onAdd && (
            <Button onClick={onAdd} variant="success" className="shrink-0 gap-2 rounded-xl">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline-block sm:w-16 sm:text-center">{t.add}</span>
            </Button>
          )}
        </div>
      </div>
      {status !== "PAID" && rows.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 text-sm">
          <span className="text-muted-foreground">{t.receivableTotal}</span>
          <span className="text-base font-semibold tabular-nums text-foreground">{formatCurrency(data?.totalOutstanding ?? 0)}</span>
        </div>
      )}
      {isLoading ? (
        <TableLoadingSkeleton />
      ) : rows.length === 0 ? (
        <TableEmptyState
          isSearch={!!debouncedSearch || status !== "OPEN" || !!kind}
          icon={<HandCoins className="h-8 w-8 text-muted-foreground/40" />}
          title={labels.none}
          description={labels.noneDesc}
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className={cn(TH, "hidden sm:table-cell")}>{sortable("debtDate", t.cashDate)}</th>
                  <th className={cn(TH, "w-full")}>{sortable("name", labels.name)}</th>
                  <th className={cn(TH, "hidden md:table-cell")}>{sortable("dueDate", t.receivableDue)}</th>
                  <th className={cn(TH, "hidden lg:table-cell")}>{t.cashStatus}</th>
                  <th className={cn(TH, "hidden text-right lg:table-cell")}>{t.receivableAmount}</th>
                  <th className={cn(TH, "text-right")}>{sortable("outstanding", t.receivableLeft)}</th>
                  <th className={cn(TH, "w-12")} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.uuid} className="h-12 cursor-pointer transition-colors hover:bg-accent/40" onClick={() => onAction(row, "detail")}>
                    <td className="hidden whitespace-nowrap px-5 py-3 text-muted-foreground sm:table-cell">{entryDate(row.debtDate)}</td>
                    <td className="max-w-0 truncate px-5 py-3 text-muted-foreground">
                      <span className="name-case font-medium text-foreground">{nameOf(row)}</span>
                      {` · ${[originOf(row), row.description].filter(Boolean).join(" · ")}`}
                    </td>
                    <td
                      className={cn("hidden whitespace-nowrap px-5 py-3 md:table-cell", isOverdue(row) ? "font-medium text-destructive" : "text-muted-foreground")}
                    >
                      {row.dueDate ? entryDate(row.dueDate) : "—"}
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-3 lg:table-cell">
                      <StatusBadge status={row.paymentStatus} label={getSalePaymentStatusLabel(row.paymentStatus, t)} />
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-3 text-right tabular-nums text-muted-foreground lg:table-cell">
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums text-foreground">{formatCurrency(row.outstanding)}</td>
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
                        <DropdownMenuContent align="end" className="w-48 rounded-xl">
                          {actionsOf(row)
                            .filter((a) => a.show)
                            .map((a) => (
                              <DropdownMenuItem key={a.key} onSelect={() => onAction(row, a.key)} className="gap-2.5 rounded-lg">
                                <a.icon className="h-4 w-4 text-muted-foreground" />
                                {a.label}
                              </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePaginationFooter
            page={page}
            limit={limit}
            total={data?.meta.total ?? 0}
            totalPages={data?.meta.totalPages ?? 1}
            onPageChange={setPage}
            onLimitChange={handleLimitChange}
            labels={t}
          />
        </>
      )}
    </>
  );
}
