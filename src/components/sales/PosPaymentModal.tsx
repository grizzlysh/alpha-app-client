import type { JSX } from "react";
import { useEffect, useState } from "react";
import { CreditCard, Banknote, Handshake, Loader2, ArrowRight } from "lucide-react";

import { cn } from "@/utils/cn";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Translations } from "@/configs/i18n";
import type { DownPayment, PaymentMethod, SaleType } from "@/types/sale";
import type { CartItem } from "./PosCartPanel";
import { formatCurrency } from "./salesUtils";
import { computeTotals } from "@/utils/saleMath";

type PaymentOption = "CASH" | "CARD" | "CREDIT";

export interface PaymentConfirmation {
  saleType: SaleType;
  paymentMethod: PaymentMethod | null;
  amountReceived: number;
  /** Credit sales with a down payment. */
  downPayment?: DownPayment;
  discount: number;
  description: string;
}

export interface PosPaymentModalProps {
  t: Translations;
  items: CartItem[];
  ppnPercentage: number;
  /** Largest header discount (as % of subtotal) the user may give without override permission. */
  maxDiscountPercentage: number;
  canOverrideDiscount: boolean;
  customerUuid: string;
  customerLabel: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (result: PaymentConfirmation) => void;
}

function parseAmount(raw: string): number {
  return parseInt(raw.replace(/[^0-9]/g, ""), 10) || 0;
}

export function PosPaymentModal({
  t,
  items,
  ppnPercentage,
  maxDiscountPercentage,
  canOverrideDiscount,
  customerUuid,
  customerLabel,
  isSubmitting,
  onCancel,
  onConfirm,
}: PosPaymentModalProps): JSX.Element {
  const [option, setOption] = useState<PaymentOption>("CASH");
  const [discountInput, setDiscountInput] = useState("");
  const [downPaymentInput, setDownPaymentInput] = useState("");
  const [downPaymentMethod, setDownPaymentMethod] = useState<DownPayment["paymentMethod"]>("CASH");
  const [description, setDescription] = useState("");
  const [receivedInput, setReceivedInput] = useState("");

  const isCreditDisabled = !customerUuid;

  // Same formula as the server: discount comes off the subtotal, PPN is charged on the rest.
  const base = computeTotals(items, 0, ppnPercentage);
  const maxDiscountAmount = canOverrideDiscount
    ? base.subtotal
    : Math.floor((base.subtotal * maxDiscountPercentage) / 100);
  const discount = Math.min(parseAmount(discountInput), maxDiscountAmount);
  const totals = computeTotals(items, discount, ppnPercentage);
  const subtotal = totals.subtotal;
  const ppnAmount = totals.ppnAmount;
  const discountPercent = subtotal > 0 ? Math.round((discount / subtotal) * 100 * 10) / 10 : 0;
  const amountDue = totals.grandTotal;
  const downPayment = option === "CREDIT" ? parseAmount(downPaymentInput) : 0;
  const remaining = amountDue - downPayment;
  const isDownPaymentTooLarge = downPayment > 0 && downPayment >= amountDue;

  // Cash: what the customer hands over (defaults to the exact amount) and the change.
  const received = receivedInput === "" ? amountDue : parseAmount(receivedInput);
  const change = Math.max(0, received - amountDue);
  const isCashShort = option === "CASH" && received < amountDue;
  const quickAmounts = [...new Set([50000, 100000, 200000].map((n) => Math.max(n, Math.ceil(amountDue / n) * n)))]
    .filter((n) => n > amountDue)
    .slice(0, 3);

  function handleOptionChange(next: PaymentOption): void {
    if (next === "CREDIT" && isCreditDisabled) return;
    setOption(next);
    setDownPaymentInput("");
  }

  function handleConfirm(): void {
    if (isSubmitting) return;
    if (option === "CREDIT") {
      if (isCreditDisabled || isDownPaymentTooLarge) return;
      onConfirm({
        saleType: "CREDIT",
        paymentMethod: null,
        amountReceived: downPayment,
        ...(downPayment > 0 && { downPayment: { amount: downPayment, paymentMethod: downPaymentMethod } }),
        discount,
        description,
      });
      return;
    }
    if (isCashShort) return;
    onConfirm({
      saleType: "CASH",
      paymentMethod: option === "CASH" ? "CASH" : "TRANSFER",
      amountReceived: option === "CASH" ? received : amountDue,
      discount,
      description,
    });
  }

  // Enter (outside the note field) or F9 confirms — the cashier never needs the mouse.
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const inTextarea = e.target instanceof HTMLTextAreaElement;
      if (e.key === "F9" || (e.key === "Enter" && !inTextarea)) {
        e.preventDefault();
        handleConfirm();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const confirmLabel =
    option === "CASH" ? t.posAcceptCash : option === "CARD" ? t.posAcceptCard : t.posAcceptCredit;
  const isConfirmDisabled = isSubmitting || (option === "CREDIT" && (isCreditDisabled || isDownPaymentTooLarge)) || isCashShort;

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onCancel()}>
      <DialogContent className="grid sm:max-h-[92vh] max-w-4xl grid-cols-1 gap-0 overflow-y-auto p-0 md:grid-cols-[1fr,360px] lg:grid-cols-[1fr,400px]">
        {/* ── Left panel ── */}
        <div className="flex flex-col">
          <div className="border-b border-border px-6 py-4">
            <p className="text-xl font-bold text-foreground">
              {t.posPayLabel} {formatCurrency(amountDue)}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">{t.posSelectPaymentMethod}</p>
          </div>

          <div className="space-y-5 px-6 py-5">
            {/* Payment method */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.posMethodSectionLabel}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleOptionChange("CASH")}
                  disabled={isSubmitting}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                    option === "CASH" ? "border-success bg-success/10" : "border-border hover:border-primary/40"
                  )}
                >
                  <Banknote className="h-5 w-5 text-foreground" />
                  <span className="text-xs font-medium text-foreground">{t.posPaymentMethodCash}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOptionChange("CARD")}
                  disabled={isSubmitting}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                    option === "CARD" ? "border-success bg-success/10" : "border-border hover:border-primary/40"
                  )}
                >
                  <CreditCard className="h-5 w-5 text-foreground" />
                  <span className="text-xs font-medium text-foreground">{t.posPaymentMethodCard}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOptionChange("CREDIT")}
                  disabled={isSubmitting || isCreditDisabled}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                    option === "CREDIT" ? "border-success bg-success/10" : "border-border hover:border-primary/40",
                    isCreditDisabled && "cursor-not-allowed opacity-50"
                  )}
                >
                  <Handshake className="h-5 w-5 text-foreground" />
                  <span className="text-xs font-medium text-foreground">{t.posPaymentMethodCredit}</span>
                </button>
              </div>
              <p className="text-xs text-muted-foreground/70">
                {option === "CASH"
                  ? t.posPaymentMethodCashDesc
                  : option === "CARD"
                    ? t.posPaymentMethodCardDesc
                    : t.posPaymentMethodCreditDesc}
              </p>
              {isCreditDisabled && (
                <p className="text-xs text-muted-foreground/70">{t.posCreditRequiresPatient}</p>
              )}
            </div>

            {/* Discount */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.posDiscountLabel}
              </p>
              <input
                type="text"
                inputMode="numeric"
                value={discountInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
                  const parsed = parseInt(digits, 10) || 0;
                  const clamped = Math.min(parsed, maxDiscountAmount);
                  setDiscountInput(clamped === 0 ? "" : String(clamped));
                }}
                readOnly={isSubmitting}
                placeholder="0"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base font-medium text-foreground outline-none focus:border-primary"
              />
              <p className="text-xs text-muted-foreground">
                {discountPercent}% {t.posDiscountLabel.toLowerCase()} · {t.saleTotalAmount}{" "}
                {formatCurrency(amountDue)}
                {!canOverrideDiscount && (
                  <> · {t.posDiscountMaxHint.replace("{n}", String(maxDiscountPercentage))}</>
                )}
              </p>
            </div>

            {/* Cash received + change */}
            {option === "CASH" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t.posAmountReceived}
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  value={receivedInput}
                  onChange={(e) => setReceivedInput(e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""))}
                  readOnly={isSubmitting}
                  placeholder={String(amountDue)}
                  aria-label={t.posAmountReceived}
                  autoFocus
                  className={cn(
                    "w-full rounded-xl border bg-background px-4 py-2.5 text-base font-medium text-foreground outline-none focus:border-primary",
                    isCashShort ? "border-destructive" : "border-border"
                  )}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setReceivedInput("")}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      receivedInput === "" ? "border-success bg-success/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"
                    )}
                  >
                    {t.posExactAmount}
                  </button>
                  {quickAmounts.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReceivedInput(String(n))}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                        receivedInput === String(n) ? "border-success bg-success/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      {formatCurrency(n)}
                    </button>
                  ))}
                </div>
                <p className={cn("text-sm font-semibold", isCashShort ? "text-destructive" : "text-foreground")}>
                  {isCashShort ? t.posAmountShort : `${t.posChangeDue}: ${formatCurrency(change)}`}
                </p>
              </div>
            )}

            {/* Down payment — Credit only */}
            {option === "CREDIT" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t.posDownPaymentLabel}
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  value={downPaymentInput}
                  onChange={(e) =>
                    setDownPaymentInput(e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""))
                  }
                  readOnly={isSubmitting}
                  placeholder="0"
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base font-medium text-foreground outline-none focus:border-primary"
                />
                {isDownPaymentTooLarge && <p className="text-xs text-destructive">{t.posDownPaymentTooLarge}</p>}
                {downPayment > 0 && (
                  <div role="radiogroup" aria-label={t.posDownPaymentMethod} className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{t.posDownPaymentMethod}</span>
                    {(["CASH", "TRANSFER"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={downPaymentMethod === m}
                        onClick={() => setDownPaymentMethod(m)}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          downPaymentMethod === m ? "border-success bg-success/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"
                        )}
                      >
                        {m === "CASH" ? t.cashKindCash : t.cashKindNonCash}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Note */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.posAddNote}
              </p>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.posDescriptionPlaceholder}
                rows={2}
                disabled={isSubmitting}
                className="rounded-xl bg-background"
              />
            </div>
          </div>
        </div>

        {/* ── Right panel (summary) ── */}
        <div className="flex flex-col bg-muted/30 px-5 py-5">
          <p className="text-sm font-semibold text-foreground">{t.posSummaryLabel}</p>
          <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
            {items.map((item) => (
              <div key={item.stockDetailUuid} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate text-foreground">
                  {item.quantityPieces}× <span className="name-case">{item.medicineName}</span>
                </span>
                <span className="shrink-0 text-foreground">
                  {formatCurrency(computeTotals([item], 0, 0).subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-border pt-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t.posSubtotal}</span>
              <span className="text-foreground">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                {t.posDiscountLabel} ({discountPercent}%)
              </span>
              <span className={cn(discount > 0 ? "text-destructive" : "text-foreground")}>
                -{formatCurrency(discount)}
              </span>
            </div>
            {ppnPercentage > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {t.saleTaxAmount} {ppnPercentage}%
                </span>
                <span className="text-foreground">{formatCurrency(ppnAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-base font-bold text-foreground">
              <span>{t.saleTotalAmount}</span>
              <span>{formatCurrency(amountDue)}</span>
            </div>
            {option === "CASH" && change > 0 && (
              <div className="flex items-center justify-between font-medium text-foreground">
                <span>{t.posChangeDue}</span>
                <span>{formatCurrency(change)}</span>
              </div>
            )}
            {option === "CREDIT" && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.posDownPaymentLabel}</span>
                  <span className="text-foreground">{formatCurrency(downPayment)}</span>
                </div>
                <div className="flex items-center justify-between font-medium text-foreground">
                  <span>{t.posRemainingLabel}</span>
                  <span>{formatCurrency(Math.max(0, remaining))}</span>
                </div>
              </>
            )}
          </div>

          <div className="mt-3 space-y-1 border-t border-border pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t.posPatientLabel}</span>
              <span className="text-foreground">{customerLabel}</span>
            </div>
          </div>
        </div>

        <div className="col-span-full flex justify-end gap-2 border-t border-border bg-background px-6 py-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting} className="rounded-xl">
            {t.posPaymentCancel}
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={isConfirmDisabled} className="gap-2 rounded-xl">
            {confirmLabel}
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            <kbd className="ml-1 hidden rounded border border-primary-foreground/30 px-1 text-[10px] font-medium sm:inline">Enter</kbd>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
