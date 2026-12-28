import type { JSX } from "react";
import { useState } from "react";
import { Download, Plus } from "lucide-react";

import { CashDateFilter } from "@/components/cash/CashDateFilter";
import { CashEntryFormModal } from "@/components/cash/CashEntryFormModal";
import { CashEntryTable } from "@/components/cash/CashEntryTable";
import { CashReasonModal } from "@/components/cash/CashReasonModal";
import { downloadCashEntries } from "@/components/cash/cashExport";
import { CASH_STATUSES, statusLabel } from "@/components/cash/cashLabels";
import { SearchInput } from "@/components/shared/SearchInput";
import { ToolbarMoreMenu } from "@/components/shared/ToolbarMoreMenu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { useCashEntryActions } from "@/hooks/useCashEntryActions";
import { useCashEntryList } from "@/hooks/useCashEntryList";
import { useCashCategories } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { useScrollAwareTitle } from "@/hooks/useScrollAwareTitle";
import { cn } from "@/utils/cn";

const ONLY_EXPENSES = { type: "OUT", source: "MANUAL" } as const;

export default function ExpensesPage(): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const pageTitleRef = useScrollAwareTitle();
  const canManage = can("cash.manage");
  const list = useCashEntryList(ONLY_EXPENSES);
  const { data: categories = [] } = useCashCategories("OUT");
  const { onAction, asking, closeAsking } = useCashEntryActions();
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h2 ref={pageTitleRef} className="text-2xl font-bold tracking-tight text-foreground">
          {t.navExpenses}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {can(["cash.read", "cash.manage"]) ? t.expensesSubtitle : t.expensesSubtitleOwn}
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-1 border-b border-border p-3" role="tablist" aria-label={t.cashStatus}>
          {[undefined, ...CASH_STATUSES].map((status) => (
            <button
              key={status ?? "all"}
              type="button"
              role="tab"
              aria-selected={list.filters.status === status}
              onClick={() => list.setFilters({ status })}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                list.filters.status === status ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted"
              )}
            >
              {status ? statusLabel(status, t) : t.cashAllStatuses}
            </button>
          ))}
        </div>
        <div className="border-b border-border md:overflow-x-auto">
          <div className="table-toolbar">
            <CashDateFilter dateFrom={list.filters.dateFrom} dateTo={list.filters.dateTo} onChange={list.setFilters} />
            <Combobox
              value={list.filters.categoryUuid ?? ""}
              onValueChange={(v) => list.setFilters({ categoryUuid: v || undefined })}
              options={[{ value: "", label: t.cashAllCategories }, ...categories.map((c) => ({ value: c.uuid, label: c.name }))]}
              className="shrink-0 rounded-xl md:w-44"
            />
            <SearchInput value={list.search} onChange={list.onSearchChange} placeholder={t.cashSearchPlaceholder} isFetching={list.isFetching} />
            <ToolbarMoreMenu
              actions={[
                {
                  key: "export",
                  icon: Download,
                  label: t.toolbarExportExcel,
                  description: t.cashExportDesc,
                  onSelect: () => downloadCashEntries(t.navExpenses, list.params, t),
                },
              ]}
            />
            {can(["expenses.create", "cash.manage"]) && (
              <Button onClick={() => setAdding(true)} variant="success" className="shrink-0 gap-2 rounded-xl">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t.cashAddExpense}</span>
              </Button>
            )}
          </div>
        </div>
        <CashEntryTable
          {...list.table}
          plainAmount
          canReview={canManage}
          isFiltered={list.isFiltered}
          emptyTitle={t.expensesNone}
          emptyDescription={t.expensesNoneDesc}
          onAction={onAction}
        />
      </Card>

      {adding && <CashEntryFormModal type="OUT" onClose={() => setAdding(false)} />}
      {asking && <CashReasonModal {...asking} onClose={closeAsking} />}
    </div>
  );
}
