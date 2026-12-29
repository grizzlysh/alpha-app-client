import type { JSX } from "react";
import { Loader2 } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useCashPosition } from "@/hooks/useCashQueries";
import { useCountStock } from "@/hooks/useCountStock";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";
import { formatCurrency } from "./cashLabels";

/** Everything the pharmacy owns and owes; stock counts only when ticked. */
export function CashPositionTab(): JSX.Element {
  const { t } = useLanguage();
  const { data: p } = useCashPosition();
  const [countStock, setCountStock] = useCountStock();
  if (!p) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  const assets = p.cash + p.nonCash + p.receivables + (countStock ? p.stockValue : 0);

  return (
    <Card className="max-w-2xl divide-y divide-border text-sm">
      <div className="space-y-3 px-5 py-4">
        <h3 className="font-semibold text-foreground">{t.cashPositionAssets}</h3>
        <Row label={t.cashKindCash} value={p.cash} />
        <Row label={t.cashKindNonCash} value={p.nonCash} />
        <Row label={t.cashPositionReceivables} value={p.receivables} />
        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
            <Checkbox checked={countStock} onChange={(e) => setCountStock(e.target.checked)} />
            {t.cashStockValue}
          </label>
          <span className={cn("tabular-nums", countStock ? "text-foreground" : "text-muted-foreground")}>{formatCurrency(p.stockValue)}</span>
        </div>
        <Row label={t.cashPositionTotalAssets} value={assets} strong />
      </div>
      <div className="space-y-3 px-5 py-4">
        <Row label={t.cashPositionPayables} value={-p.payables} />
        <Row label={t.cashPositionDebts} value={-p.debts} />
        <Row label={t.cashPositionNet} value={assets - p.payables - p.debts} strong />
      </div>
      <div className="space-y-1 px-5 py-4">
        {p.expiredStockValue > 0 && (
          <>
            <Row label={t.cashPositionExpired} value={p.expiredStockValue} tone="text-destructive" />
            <p className="text-xs text-muted-foreground">{t.cashPositionExpiredHint}</p>
          </>
        )}
        <p className="text-xs text-muted-foreground">{t.cashPositionHint}</p>
      </div>
    </Card>
  );
}

function Row({ label, value, strong = false, tone }: { label: string; value: number; strong?: boolean; tone?: string }): JSX.Element {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong && "text-base font-semibold")}>
      <span className={strong ? "text-foreground" : "text-muted-foreground"}>{label}</span>
      <span className={cn("tabular-nums", tone ?? (value < 0 ? "text-destructive" : "text-foreground"))}>{formatCurrency(value)}</span>
    </div>
  );
}
