import type { JSX } from "react";

import { useLanguage } from "@/hooks/useLanguage";
import type { PaymentAdjustment } from "@/types/payment";
import { formatCurrency } from "@/utils/money";

/** Under a payment that settled its bill for a different amount: what was let go, and why. */
export function AdjustmentNote({ adjustment, adjustmentReason }: PaymentAdjustment): JSX.Element | null {
  const { t } = useLanguage();
  if (Math.abs(adjustment) < 1) return null;
  // Paid too much on a debt: the payment's own note says why.
  if (adjustment < 0 && !adjustmentReason) {
    return <p className="mt-0.5 text-xs text-muted-foreground">{t.paymentOverDebt.replace("{amount}", formatCurrency(-adjustment))}</p>;
  }
  const label = adjustment < 0 ? t.paymentOver : adjustmentReason === "DISCOUNT" ? t.paymentDiscount : t.paymentRounding;
  return (
    <p className="mt-0.5 text-xs text-muted-foreground">
      {t.paymentSettled} · {label} {formatCurrency(Math.abs(adjustment))}
    </p>
  );
}
