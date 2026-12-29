import type { JSX } from "react";
import { useState } from "react";
import { ArrowLeftRight, Download } from "lucide-react";

import { SearchInput } from "@/components/shared/SearchInput";
import { ToolbarMoreMenu } from "@/components/shared/ToolbarMoreMenu";
import { Card } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { useCashEntryActions } from "@/hooks/useCashEntryActions";
import { useCashEntryList } from "@/hooks/useCashEntryList";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import type { CashAccount, CashEntrySource, CashEntryType } from "@/types/cash";
import { toDateInputValue } from "@/utils/dateHelpers";
import { CashBalances } from "./CashBalances";
import { CashDateFilter } from "./CashDateFilter";
import { CashEntryTable } from "./CashEntryTable";
import { CashOpeningAlert } from "./CashOpeningAlert";
import { CashPeriodSummary } from "./CashPeriodSummary";
import { CashReasonModal } from "./CashReasonModal";
import { CashTransferModal } from "./CashTransferModal";
import { downloadCashEntries } from "./cashExport";
import { CASH_SOURCES, sourceLabel } from "./cashLabels";

const thisMonth = (): { dateFrom: string; dateTo: string } => {
  const now = new Date();
  return { dateFrom: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)), dateTo: toDateInputValue(now) };
};

/** Balances, the period's totals, and every amount in and out. */
export function CashBookTab({ accounts }: { accounts: CashAccount[] }): JSX.Element {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const list = useCashEntryList({}, thisMonth());
  const { onAction, asking, closeAsking } = useCashEntryActions();
  const [transferring, setTransferring] = useState(false);
  const { filters, setFilters } = list;

  return (
    <div className="space-y-4">
      {canManage && <CashOpeningAlert accounts={accounts} />}
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <CashBalances accounts={accounts} />
        {/* The period and place apply to these figures and to the list below. */}
        <CashPeriodSummary
          params={{ dateFrom: filters.dateFrom || undefined, dateTo: filters.dateTo || undefined, accountUuid: filters.accountUuid }}
          filters={
            <>
              <CashDateFilter dateFrom={filters.dateFrom} dateTo={filters.dateTo} onChange={setFilters} />
              <Combobox
                value={filters.accountUuid ?? ""}
                onValueChange={(v) => setFilters({ accountUuid: v || undefined })}
                options={[{ value: "", label: t.cashAllPlaces }, ...accounts.map((a) => ({ value: a.uuid, label: a.name }))]}
                className="shrink-0 rounded-xl md:w-40"
              />
            </>
          }
        />
      </div>
      <Card className="overflow-hidden">
        <div className="border-b border-border md:overflow-x-auto">
          <div className="table-toolbar">
            <Combobox
              value={filters.type ?? ""}
              onValueChange={(v) => setFilters({ type: (v || undefined) as CashEntryType | undefined })}
              options={[
                { value: "", label: t.cashAllTypes },
                { value: "IN", label: t.cashIn },
                { value: "OUT", label: t.cashOut },
              ]}
              className="shrink-0 rounded-xl md:w-48"
            />
            <Combobox
              value={filters.source ?? ""}
              onValueChange={(v) => setFilters({ source: (v || undefined) as CashEntrySource | undefined })}
              options={[{ value: "", label: t.cashAllSources }, ...CASH_SOURCES.map((s) => ({ value: s, label: sourceLabel(s, t) }))]}
              className="shrink-0 rounded-xl md:w-44"
            />
            <SearchInput
              value={list.search}
              onChange={list.onSearchChange}
              placeholder={t.cashSearchPlaceholder}
              isFetching={list.isFetching}
              className="md:min-w-[12rem]"
            />
            <ToolbarMoreMenu
              actions={[
                canManage && { key: "transfer", icon: ArrowLeftRight, label: t.cashTransfer, description: t.cashTransferDesc, onSelect: () => setTransferring(true) },
                {
                  key: "export",
                  icon: Download,
                  label: t.toolbarExportExcel,
                  description: t.cashExportDesc,
                  separated: true,
                  onSelect: () => downloadCashEntries(t.navCash, list.params, t),
                },
              ]}
            />
          </div>
        </div>
        <CashEntryTable
          {...list.table}
          canReview={canManage}
          isFiltered={list.isFiltered}
          emptyTitle={t.cashNone}
          emptyDescription={t.cashNoneDesc}
          onAction={onAction}
        />
      </Card>

      {transferring && <CashTransferModal accounts={accounts} onClose={() => setTransferring(false)} />}
      {asking && <CashReasonModal {...asking} onClose={closeAsking} />}
    </div>
  );
}
