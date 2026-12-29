import type { JSX } from "react";
import { useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, Download, Plus } from "lucide-react";

import { SearchInput } from "@/components/shared/SearchInput";
import { ToolbarMoreMenu } from "@/components/shared/ToolbarMoreMenu";
import { Button } from "@/components/ui/button";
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
import { CashEntryFormModal } from "./CashEntryFormModal";
import { CashEntryTable } from "./CashEntryTable";
import { CashPeriodSummary } from "./CashPeriodSummary";
import { CashReasonModal } from "./CashReasonModal";
import { CashTransferModal } from "./CashTransferModal";
import { downloadCashEntries } from "./cashExport";
import { CASH_SOURCES, sourceLabel } from "./cashLabels";

type ModalState = CashEntryType | "transfer" | null;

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
  const [modal, setModal] = useState<ModalState>(null);
  const { filters, setFilters } = list;

  return (
    <div className="space-y-6">
      <CashBalances accounts={accounts} />
      {/* The period and place apply to the totals and to the list below. */}
      <div className="flex flex-wrap items-center gap-2">
        <CashDateFilter dateFrom={filters.dateFrom} dateTo={filters.dateTo} onChange={setFilters} inputClassName="md:w-52" />
        <Combobox
          value={filters.accountUuid ?? ""}
          onValueChange={(v) => setFilters({ accountUuid: v || undefined })}
          options={[{ value: "", label: t.cashAllPlaces }, ...accounts.map((a) => ({ value: a.uuid, label: a.name }))]}
          className="shrink-0 rounded-xl md:w-40"
        />
      </div>
      <CashPeriodSummary
        params={{ dateFrom: filters.dateFrom || undefined, dateTo: filters.dateTo || undefined, accountUuid: filters.accountUuid }}
      />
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
                canManage && { key: "income", icon: ArrowDownLeft, label: t.cashAddIncome, description: t.cashAddIncomeDesc, onSelect: () => setModal("IN") },
                canManage && { key: "transfer", icon: ArrowLeftRight, label: t.cashTransfer, description: t.cashTransferDesc, onSelect: () => setModal("transfer") },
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
            {canManage && (
              <Button onClick={() => setModal("OUT")} variant="success" className="shrink-0 gap-2 rounded-xl">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t.cashAddExpense}</span>
              </Button>
            )}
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

      {(modal === "IN" || modal === "OUT") && <CashEntryFormModal type={modal} onClose={() => setModal(null)} />}
      {modal === "transfer" && <CashTransferModal accounts={accounts} onClose={() => setModal(null)} />}
      {asking && <CashReasonModal {...asking} onClose={closeAsking} />}
    </div>
  );
}
