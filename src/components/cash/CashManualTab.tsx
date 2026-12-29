import type { JSX } from "react";
import { useState } from "react";
import { Download, Plus } from "lucide-react";

import { SearchInput } from "@/components/shared/SearchInput";
import { ToolbarMoreMenu } from "@/components/shared/ToolbarMoreMenu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCashEntryActions } from "@/hooks/useCashEntryActions";
import { useCashEntryList } from "@/hooks/useCashEntryList";
import { useCashCategories } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import type { CashEntryStatus, CashEntryType } from "@/types/cash";
import { CashDateFilter } from "./CashDateFilter";
import { CashEntryFormModal } from "./CashEntryFormModal";
import { CashEntryTable } from "./CashEntryTable";
import { CashReasonModal } from "./CashReasonModal";
import { downloadCashEntries } from "./cashExport";
import { CASH_STATUSES, statusLabel } from "./cashLabels";

const ALL = "all";
/** Income is approved or cancelled; only an expense can be rejected and paid back. */
const INCOME_STATUSES: CashEntryStatus[] = ["PENDING", "APPROVED", "VOID"];

interface CashManualTabProps {
  type: CashEntryType;
  /** Status shown first, e.g. from a notification. */
  initialStatus?: CashEntryStatus;
}

/** Income or expenses typed in by hand: recording them, and reviewing what staff recorded. */
export function CashManualTab({ type, initialStatus }: CashManualTabProps): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const list = useCashEntryList({ type, source: "MANUAL" }, { status: initialStatus });
  const { data: categories = [] } = useCashCategories(type);
  const { onAction, asking, closeAsking } = useCashEntryActions();
  const [adding, setAdding] = useState(false);
  const isExpense = type === "OUT";
  const title = isExpense ? t.cashExpense : t.cashIncome;

  return (
    <>
      <Card className="overflow-hidden">
        <Tabs
          value={list.filters.status ?? ALL}
          onValueChange={(v) => list.setFilters({ status: v === ALL ? undefined : (v as CashEntryStatus) })}
        >
          <TabsList variant="line" aria-label={t.cashStatus} className="px-5">
            <TabsTrigger value={ALL}>{t.cashAllStatuses}</TabsTrigger>
            {(isExpense ? CASH_STATUSES : INCOME_STATUSES).map((status) => (
              <TabsTrigger key={status} value={status}>
                {statusLabel(status, t)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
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
                  onSelect: () => downloadCashEntries(title, list.params, t),
                },
              ]}
            />
            {can(["expenses.create", "cash.manage"]) && (
              <Button onClick={() => setAdding(true)} variant="success" className="shrink-0 gap-2 rounded-xl">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{isExpense ? t.cashAddExpense : t.cashAddIncome}</span>
              </Button>
            )}
          </div>
        </div>
        <CashEntryTable
          {...list.table}
          plainAmount
          canReview={can("cash.manage")}
          isFiltered={list.isFiltered}
          emptyTitle={isExpense ? t.expensesNone : t.incomeNone}
          emptyDescription={isExpense ? t.expensesNoneDesc : t.incomeNoneDesc}
          onAction={onAction}
        />
      </Card>

      {adding && <CashEntryFormModal type={type} onClose={() => setAdding(false)} />}
      {asking && <CashReasonModal {...asking} onClose={closeAsking} />}
    </>
  );
}
