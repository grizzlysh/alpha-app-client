import type { JSX } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

import { Card } from "@/components/ui/card";
import { CASH_KEY } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { getCashSummary } from "@/service/cashService";
import type { RootState } from "@/store";
import type { CashSummaryParams } from "@/types/cash";
import { cn } from "@/utils/cn";
import { formatCurrency, sourceLabel } from "./cashLabels";

/** Balance at the start, money in and out, and balance at the end of the chosen period. */
export function CashPeriodSummary({ params }: { params: CashSummaryParams }): JSX.Element | null {
  const { t } = useLanguage();
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const { data: summary } = useQuery({
    queryKey: [CASH_KEY, "summary", pharmacyUuid, params],
    queryFn: () => getCashSummary(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  if (!summary) return null;

  const figures = [
    { label: t.cashPeriodOpening, value: summary.openingBalance, tone: "text-foreground" },
    { label: t.cashPeriodIn, value: summary.totalIn, tone: "text-success" },
    { label: t.cashPeriodOut, value: summary.totalOut, tone: "text-destructive" },
    { label: t.cashPeriodClosing, value: summary.closingBalance, tone: "text-foreground" },
  ];
  return (
    <Card className="divide-y divide-border">
      <dl className="grid grid-cols-2 gap-4 px-5 py-4 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className={cn("truncate text-lg font-semibold tabular-nums", f.tone)}>{formatCurrency(f.value)}</dd>
          </div>
        ))}
      </dl>
      {summary.breakdown.length > 0 && (
        <details className="px-5 py-3 text-sm">
          <summary className="cursor-pointer font-medium text-foreground">{t.cashBreakdown}</summary>
          <div className="mt-3 grid gap-x-8 gap-y-4 md:grid-cols-2">
            {(["IN", "OUT"] as const).map((type) => (
              <section key={type}>
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {type === "IN" ? t.cashPeriodIn : t.cashPeriodOut}
                </h3>
                <ul className="divide-y divide-border">
                  {summary.breakdown
                    .filter((b) => b.type === type)
                    .map((b) => (
                      <li key={`${b.source}-${b.category ?? ""}`} className="flex justify-between gap-3 py-1.5">
                        <span className="min-w-0 truncate text-muted-foreground">{b.category ?? sourceLabel(b.source, t)}</span>
                        <span className="tabular-nums text-foreground">{formatCurrency(b.amount)}</span>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </details>
      )}
    </Card>
  );
}
