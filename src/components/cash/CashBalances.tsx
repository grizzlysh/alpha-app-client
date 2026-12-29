import type { JSX } from "react";

import { EmaraMark } from "@/components/shared/EmaraMark";
import { Checkbox } from "@/components/ui/checkbox";
import { useCashPosition } from "@/hooks/useCashQueries";
import { useCountStock } from "@/hooks/useCountStock";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashAccount } from "@/types/cash";
import { formatCurrency, kindLabel } from "./cashLabels";

/** Largest size up to 30px at which the amount stays on one line of its container (a bold digit is about 0.6em wide). */
const oneLineSize = (amount: string): string => `min(1.875rem, ${(100 / (amount.length * 0.6)).toFixed(2)}cqw)`;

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
      className="relative isolate flex flex-col overflow-hidden rounded-xl balance-gradient p-5 text-white shadow-sm"
    >
      {/* The brand ribbon, fading into the corner. */}
      <EmaraMark tone="white" className="absolute -bottom-6 -right-8 -z-10 h-36 opacity-[0.07]" />

      <p className="text-sm text-white/90">{t.cashTotalBalance}</p>
      <div className="mb-4 mt-0.5 [container-type:inline-size]">
        <p className="whitespace-nowrap font-bold leading-9 tabular-nums tracking-tight" style={{ fontSize: oneLineSize(formatCurrency(total)) }}>
          {formatCurrency(total)}
        </p>
      </div>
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
            <Checkbox size="sm" checked={countStock} onChange={(e) => setCountStock(e.target.checked)} className="[&>input:checked]:border-white/80 [&>input]:border-white/80" />
            <span className="min-w-0 flex-1 truncate text-white/90">{t.cashCountStock}</span>
            <span className="whitespace-nowrap tabular-nums text-white/90">{formatCurrency(position.stockValue)}</span>
          </label>
          {countStock && (
            <p className="flex justify-between gap-3 font-semibold">
              <span className="min-w-0 truncate">{t.cashTotalWithStock}</span>
              <span className="whitespace-nowrap tabular-nums">{formatCurrency(total + position.stockValue)}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
