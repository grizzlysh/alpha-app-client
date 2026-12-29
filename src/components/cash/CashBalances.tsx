import type { JSX } from "react";

import { EmaraMark } from "@/components/shared/EmaraMark";
import { Checkbox } from "@/components/ui/checkbox";
import { useCashPosition } from "@/hooks/useCashQueries";
import { useCountStock } from "@/hooks/useCountStock";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashAccount } from "@/types/cash";
import { formatCurrency, kindLabel } from "./cashLabels";

/** The total, what each place holds, and the stock value when the user wants it counted. */
export function CashBalances({ accounts }: { accounts: CashAccount[] }): JSX.Element {
  const { t } = useLanguage();
  const { data: position } = useCashPosition();
  const [countStock, setCountStock] = useCountStock();

  const shown = accounts.filter((a) => a.isActive || a.balance !== 0);
  const total = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <section
      aria-label={t.cashTotalBalance}
      className="relative isolate flex flex-col overflow-hidden rounded-xl bg-gradient-to-br from-brand-start via-brand-mid to-brand-end p-5 text-white shadow-sm"
    >
      {/* Light from the top right, and the brand ribbon fading into the corner. */}
      <div aria-hidden className="absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <EmaraMark tone="white" className="absolute -bottom-6 -right-8 -z-10 h-36 opacity-[0.07]" />

      <p className="text-sm text-white/90">{t.cashTotalBalance}</p>
      <p className="mb-4 mt-0.5 text-3xl font-bold tabular-nums tracking-tight">{formatCurrency(total)}</p>
      <ul className="divide-y divide-white/15 border-t border-white/15 text-sm">
        {shown.map((a) => (
          <li key={a.uuid} className="py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-medium">
                {a.name} <span className="font-normal text-white/80">· {kindLabel(a.kind, t)}</span>
              </span>
              <span className="whitespace-nowrap font-semibold tabular-nums">{formatCurrency(a.balance)}</span>
            </div>
            {a.inTills > 0 && <p className="text-xs text-white/80">{t.cashInTills.replace("{amount}", formatCurrency(a.inTills))}</p>}
          </li>
        ))}
      </ul>
      {position && (
        <div className="mt-auto space-y-1.5 border-t border-white/15 pt-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <Checkbox size="sm" checked={countStock} onChange={(e) => setCountStock(e.target.checked)} className="[&>input]:border-white/70" />
            <span className="min-w-0 flex-1 text-white/90">{t.cashCountStock}</span>
            <span className="whitespace-nowrap tabular-nums text-white/90">{formatCurrency(position.stockValue)}</span>
          </label>
          {countStock && (
            <p className="flex justify-between gap-3 font-semibold">
              <span>{t.cashTotalWithStock}</span>
              <span className="whitespace-nowrap tabular-nums">{formatCurrency(total + position.stockValue)}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
