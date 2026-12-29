import type { JSX } from "react";
import { useSearchParams } from "react-router-dom";

import { CashAccountsTab } from "@/components/cash/CashAccountsTab";
import { CashBookTab } from "@/components/cash/CashBookTab";
import { CashCategoriesTab } from "@/components/cash/CashCategoriesTab";
import { CashManualTab } from "@/components/cash/CashManualTab";
import { CashPositionTab } from "@/components/cash/CashPositionTab";
import { DebtsTab } from "@/components/cash/DebtsTab";
import { CASH_STATUSES } from "@/components/cash/cashLabels";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCashAccounts } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { useScrollAwareTitle } from "@/hooks/useScrollAwareTitle";

type CashTab = "all" | "income" | "expenses" | "debts" | "position" | "settings";

/** The cash book. Staff without cash.read get their own income and expenses, and what customers owe. */
export default function CashPage(): JSX.Element {
  const { t } = useLanguage();
  const can = useCan();
  const pageTitleRef = useScrollAwareTitle();
  const [searchParams, setSearchParams] = useSearchParams();
  const canRead = can(["cash.read", "cash.manage"]);
  const { data: accounts = [] } = useCashAccounts(canRead);

  const tabs: { value: CashTab; label: string }[] = [
    ...(canRead ? [{ value: "all" as const, label: t.cashTabBook }] : []),
    { value: "income", label: t.cashIncome },
    { value: "expenses", label: t.cashExpense },
    { value: "debts", label: canRead ? t.cashTabDebts : t.cashTabReceivables },
    ...(canRead ? [{ value: "position" as const, label: t.cashTabPosition }] : []),
    ...(can("cash.manage") ? [{ value: "settings" as const, label: t.cashTabSettings }] : []),
  ];
  const asked = searchParams.get("tab");
  const tab = tabs.find((x) => x.value === asked)?.value ?? (canRead ? "all" : "expenses");
  const status = CASH_STATUSES.find((s) => s === searchParams.get("status"));

  return (
    <div className="space-y-6">
      <div>
        <h2 ref={pageTitleRef} className="text-2xl font-bold tracking-tight text-foreground">
          {t.navCash}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{canRead ? t.cashSubtitle : t.cashSubtitleOwn}</p>
      </div>
      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v }, { replace: true })} className="gap-4">
        <TabsList aria-label={t.navCash}>
          {tabs.map((x) => (
            <TabsTrigger key={x.value} value={x.value}>
              {x.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="all">
          <CashBookTab accounts={accounts} />
        </TabsContent>
        <TabsContent value="income">
          <CashManualTab key={status} type="IN" initialStatus={status} />
        </TabsContent>
        <TabsContent value="expenses">
          <CashManualTab key={status} type="OUT" initialStatus={status} />
        </TabsContent>
        <TabsContent value="debts">
          <DebtsTab showPayables={canRead} />
        </TabsContent>
        <TabsContent value="position">
          <CashPositionTab />
        </TabsContent>
        <TabsContent value="settings" className="space-y-6">
          <CashAccountsTab accounts={accounts} />
          <CashCategoriesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
