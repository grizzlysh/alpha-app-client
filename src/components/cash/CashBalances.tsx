import type { JSX } from "react";
import { useState } from "react";
import { Landmark, Vault } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useCashPosition } from "@/hooks/useCashQueries";
import { useCountStock } from "@/hooks/useCountStock";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import type { CashAccount } from "@/types/cash";
import { cn } from "@/utils/cn";
import { CashOpeningModal } from "./CashOpeningModal";
import { formatCurrency, kindLabel } from "./cashLabels";

interface CashBalancesProps {
  accounts: CashAccount[];
}

/** What each place holds, the total, and the stock value when the user wants it counted. */
export function CashBalances({ accounts }: CashBalancesProps): JSX.Element {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const { data: position } = useCashPosition();
  const [countStock, setCountStock] = useCountStock();
  const [opening, setOpening] = useState<CashAccount | null>(null);

  const shown = accounts.filter((a) => a.isActive || a.balance !== 0);
  const missing = accounts.filter((a) => a.isActive && !a.openingAt);
  const total = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="space-y-4">
      {canManage && missing.length > 0 && (
        <div role="alert" className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <p className="font-semibold text-foreground">{t.cashOpeningTitle}</p>
          <p className="text-muted-foreground">{t.cashOpeningDesc.replace("{names}", missing.map((a) => a.name).join(", "))}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {missing.map((a) => (
              <Button key={a.uuid} type="button" size="sm" variant="outline" className="rounded-lg" onClick={() => setOpening(a)}>
                {t.cashOpeningSet} {a.name}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="space-y-2 px-5 py-4">
          <p className="text-sm text-muted-foreground">{t.cashTotalBalance}</p>
          <p className={cn("text-2xl font-bold tabular-nums tracking-tight", total < 0 ? "text-destructive" : "text-foreground")}>
            {formatCurrency(total)}
          </p>
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
            <Checkbox size="sm" checked={countStock} onChange={(e) => setCountStock(e.target.checked)} />
            {t.cashCountStock}
          </label>
          {position && (
            <dl className="space-y-0.5 border-t border-border pt-2 text-xs text-muted-foreground">
              <div className="flex justify-between gap-2">
                <dt>{t.cashStockValue}</dt>
                <dd className="whitespace-nowrap tabular-nums">{formatCurrency(position.stockValue)}</dd>
              </div>
              {countStock && (
                <div className="flex justify-between gap-2 text-sm font-semibold text-foreground">
                  <dt>{t.cashTotalWithStock}</dt>
                  <dd className="whitespace-nowrap tabular-nums">{formatCurrency(total + position.stockValue)}</dd>
                </div>
              )}
            </dl>
          )}
        </Card>
        {shown.map((a) => {
          const Icon = a.kind === "CASH" ? Vault : Landmark;
          return (
            <Card key={a.uuid} className="space-y-1 px-5 py-4">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Icon className="h-4 w-4 flex-shrink-0" aria-hidden />
                <span className="truncate">{a.name}</span>
                <span className="ml-auto flex-shrink-0 text-xs">{kindLabel(a.kind, t)}</span>
              </p>
              <p className={cn("text-xl font-bold tabular-nums tracking-tight", a.balance < 0 ? "text-destructive" : "text-foreground")}>
                {formatCurrency(a.balance)}
              </p>
              {a.inTills > 0 && <p className="text-xs text-muted-foreground">{t.cashInTills.replace("{amount}", formatCurrency(a.inTills))}</p>}
            </Card>
          );
        })}
      </div>
      {opening && <CashOpeningModal account={opening} onClose={() => setOpening(null)} />}
    </div>
  );
}
