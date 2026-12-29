import type { JSX, ReactNode } from "react";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useSelector } from "react-redux";

import { Card } from "@/components/ui/card";
import { CASH_KEY } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { getCashSummary } from "@/service/cashService";
import type { RootState } from "@/store";
import type { CashEntryType, CashSummary, CashSummaryParams } from "@/types/cash";
import { cn } from "@/utils/cn";
import { formatCurrency, sourceLabel } from "./cashLabels";

/** Kinds shown per side before "show all". */
const TOP = 3;

interface CashPeriodSummaryProps {
  params: CashSummaryParams;
  /** The filters these figures follow. */
  filters: ReactNode;
}

/** Money in and out over the chosen period by kind, between the balance at its start and at its end. */
export function CashPeriodSummary({ params, filters }: CashPeriodSummaryProps): JSX.Element {
  const { t } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const { data: summary } = useQuery({
    queryKey: [CASH_KEY, "summary", pharmacyUuid, params],
    queryFn: () => getCashSummary(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
    select: (res) => res.data ?? undefined,
  });
  const kinds = (type: CashEntryType): number => summary?.breakdown.filter((b) => b.type === type).length ?? 0;
  const hasMore = Math.max(kinds("IN"), kinds("OUT")) > TOP;

  return (
    <Card className="flex min-w-0 flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-foreground">{t.cashFlowTitle}</h3>
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">{filters}</div>
      </div>
      {summary && (
        <>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <FlowSide type="IN" summary={summary} limit={showAll ? undefined : TOP} />
            <FlowSide type="OUT" summary={summary} limit={showAll ? undefined : TOP} />
          </div>
          {hasMore && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="w-fit rounded text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showAll ? t.cashShowLess : t.cashShowAll}
            </button>
          )}
          <dl className="mt-auto flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-border pt-3 text-sm">
            {[
              { label: t.cashPeriodOpening, value: summary.openingBalance },
              { label: t.cashPeriodClosing, value: summary.closingBalance },
            ].map((f) => (
              <div key={f.label} className="flex gap-2">
                <dt className="text-muted-foreground">{f.label}</dt>
                <dd className="font-semibold tabular-nums text-foreground">{formatCurrency(f.value)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  );
}

function FlowSide({ type, summary, limit }: { type: CashEntryType; summary: CashSummary; limit?: number }): JSX.Element {
  const { t } = useLanguage();
  const isIn = type === "IN";
  const Icon = isIn ? ArrowDownLeft : ArrowUpRight;
  const total = isIn ? summary.totalIn : summary.totalOut;
  const items = summary.breakdown.filter((b) => b.type === type).sort((a, b) => b.amount - a.amount);

  return (
    <section className="min-w-0 space-y-3">
      <h4 className={cn("flex items-baseline justify-between gap-3 font-semibold", isIn ? "text-success" : "text-destructive")}>
        <span className="flex items-center gap-2 text-sm">
          <Icon className="h-4 w-4 flex-shrink-0" aria-hidden />
          {isIn ? t.cashPeriodIn : t.cashPeriodOut}
        </span>
        <span className="whitespace-nowrap text-lg font-bold tabular-nums">{formatCurrency(total)}</span>
      </h4>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.cashFlowNone}</p>
      ) : (
        <ul className="space-y-2.5 text-sm">
          {items.slice(0, limit).map((b) => (
            <li key={`${b.source}-${b.category ?? ""}`} className="space-y-1.5">
              <div className="flex justify-between gap-3">
                <span className="min-w-0 truncate text-foreground">{b.category ?? sourceLabel(b.source, t)}</span>
                <span className="whitespace-nowrap tabular-nums text-foreground">{formatCurrency(b.amount)}</span>
              </div>
              <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full min-w-1.5 rounded-full transition-[width] duration-300 motion-reduce:transition-none", isIn ? "bg-primary" : "bg-destructive")}
                  style={{ width: `${total > 0 ? Math.min(100, (b.amount / total) * 100) : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
