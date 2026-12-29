import type { Translations } from "@/configs/i18n";
import type { ShiftStatus } from "@/types/shift";

import { formatCurrency, shownAmount } from "@/utils/money";

export { formatCurrency };

export const shiftStatusLabel = (status: ShiftStatus, t: Translations): string =>
  status === "OPEN" ? t.shiftStatusOpen : t.shiftStatusClosed;

/** A cash difference with its sign: "−Rp 5.000" short, "+Rp 5.000" over, "Rp 0" balanced. */
export function formatDifference(difference: number): string {
  if (shownAmount(difference) === 0) return formatCurrency(0);
  return `${difference > 0 ? "+" : "−"}${formatCurrency(Math.abs(difference))}`;
}

/** Tailwind text colour for a cash difference (balanced / over / short). */
export function differenceTone(difference: number): string {
  if (shownAmount(difference) === 0) return "text-success";
  return difference > 0 ? "text-warning" : "text-destructive";
}
