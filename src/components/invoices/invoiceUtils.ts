import type { Translations } from "@/configs/i18n";
import type { Invoice, PaymentStatus } from "@/types/invoice";
import { AVATAR_COLORS_RICH } from "@/utils/avatarHelpers";

export { formatDate } from "@/utils/dateHelpers";
export { formatCurrency } from "@/utils/money";

/** What is still owed to the distributor. */
export const invoiceOutstanding = (i: Pick<Invoice, "totalAmount" | "paidAmount" | "adjustmentAmount">): number =>
  Math.max(0, i.totalAmount - i.paidAmount - i.adjustmentAmount);

export function getPaymentStatusLabel(
  status: PaymentStatus,
  t: Translations
): string {
  const map: Record<PaymentStatus, string> = {
    UNPAID: t.invoicePaymentStatusUnpaid,
    PARTIAL: t.invoicePaymentStatusPartial,
    PAID: t.invoicePaymentStatusPaid,
  };
  return map[status] ?? status;
}

export function canDelete(status: PaymentStatus): boolean {
  return status === "UNPAID";
}

export function getInvoiceAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) & 0xffffffff;
  }
  return AVATAR_COLORS_RICH[Math.abs(hash) % AVATAR_COLORS_RICH.length];
}

export function getInvoiceInitials(invoiceNumber: string): string {
  const clean = invoiceNumber.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return clean.slice(0, 2) + clean.slice(-2);
}
