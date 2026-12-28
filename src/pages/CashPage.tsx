import type { JSX } from "react";

import { CashAccountsTab } from "@/components/cash/CashAccountsTab";
import { CashBookTab } from "@/components/cash/CashBookTab";
import { CashCategoriesTab } from "@/components/cash/CashCategoriesTab";
import { CashPositionTab } from "@/components/cash/CashPositionTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCashAccounts } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { useScrollAwareTitle } from "@/hooks/useScrollAwareTitle";

export default function CashPage(): JSX.Element {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const pageTitleRef = useScrollAwareTitle();
  const { data: accounts = [] } = useCashAccounts();

  return (
    <div className="space-y-6">
      <div>
        <h2 ref={pageTitleRef} className="text-2xl font-bold tracking-tight text-foreground">
          {t.navCash}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t.cashSubtitle}</p>
      </div>
      <Tabs defaultValue="book" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 p-1">
          <TabsTrigger value="book">{t.cashTabBook}</TabsTrigger>
          <TabsTrigger value="position">{t.cashTabPosition}</TabsTrigger>
          {canManage && <TabsTrigger value="accounts">{t.cashTabAccounts}</TabsTrigger>}
          {canManage && <TabsTrigger value="categories">{t.cashTabCategories}</TabsTrigger>}
        </TabsList>
        <TabsContent value="book">
          <CashBookTab accounts={accounts} />
        </TabsContent>
        <TabsContent value="position">
          <CashPositionTab />
        </TabsContent>
        {canManage && (
          <TabsContent value="accounts">
            <CashAccountsTab accounts={accounts} />
          </TabsContent>
        )}
        {canManage && (
          <TabsContent value="categories">
            <CashCategoriesTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
