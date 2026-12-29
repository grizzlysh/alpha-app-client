import type { JSX } from "react";
import { useSearchParams } from "react-router-dom";

import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/hooks/useLanguage";
import type { DebtStatus } from "@/types/debt";
import { PayablesTab } from "./PayablesTab";
import { ReceivablesTab } from "./ReceivablesTab";

/** What is owed both ways. What the pharmacy owes is only for those who see the balances. */
export function DebtsTab({ showPayables }: { showPayables: boolean }): JSX.Element {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = showPayables && searchParams.get("view") === "payables" ? "payables" : "receivables";
  // A notification opens the list with its status already chosen.
  const status: DebtStatus = searchParams.get("status") === "OVERDUE" ? "OVERDUE" : "OPEN";

  if (!showPayables) {
    return (
      <Card className="overflow-hidden">
        <ReceivablesTab key={status} initialStatus={status} />
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <Tabs value={view} onValueChange={(v) => setSearchParams({ tab: "debts", view: v }, { replace: true })} className="gap-0">
        <TabsList variant="line" aria-label={t.cashTabDebts} className="px-5">
          <TabsTrigger value="receivables">{t.cashTabReceivables}</TabsTrigger>
          <TabsTrigger value="payables">{t.cashTabPayables}</TabsTrigger>
        </TabsList>
        <TabsContent value="receivables">
          <ReceivablesTab key={status} initialStatus={status} />
        </TabsContent>
        <TabsContent value="payables">
          <PayablesTab key={status} initialStatus={status} />
        </TabsContent>
      </Tabs>
    </Card>
  );
}
