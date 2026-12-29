import type { JSX, ReactNode } from "react";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { CashDialog, CashField } from "@/components/cash/CashDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { MoneyInput } from "@/components/ui/money-input";
import { Textarea } from "@/components/ui/textarea";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useCashSources } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import type { ApiResponse } from "@/types/api";
import type { SettleReason } from "@/types/payment";
import { cn } from "@/utils/cn";
import { toDateInputValue } from "@/utils/dateHelpers";
import { formatCurrency, moneySettings } from "@/utils/money";

export interface DebtPaymentValues {
  amount: number;
  /** Settle the bill although the amount differs from what is owed. */
  settleAs?: SettleReason;
  paymentMethod: "CASH" | "TRANSFER";
  paymentDate: string;
  description?: string;
  accountUuid?: string;
}

const makeSchema = (t: Translations) =>
  z.object({
    paymentMethod: z.enum(["CASH", "TRANSFER"]),
    paymentDate: z.string().min(1, t.salePaymentDateRequired),
    description: z.string().trim().max(500),
  });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

interface DebtPaymentModalProps {
  icon: LucideIcon;
  /** Which bill: its number and who it is with. */
  reference: ReactNode;
  owed: number;
  /** A cashier on a patient's debt: only up to the rounding limit may be left off. */
  limitShort?: boolean;
  /** More than what is owed is fine when the note says why (a lender's late fee). */
  overNote?: boolean;
  /** Paid out of a chosen cash account (supplier invoices and other debts). */
  choosesAccount?: boolean;
  /** Query keys to refresh besides the cash book. */
  refresh?: string[];
  onPay: (values: DebtPaymentValues) => Promise<ApiResponse<unknown>>;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Records a payment on something owed: a supplier invoice, a credit sale or
 * another debt. When the amount differs from what is owed, a tick settles the rest
 * as rounding or a discount; the cash book always gets the real amount.
 */
export function DebtPaymentModal({
  icon,
  reference,
  owed,
  limitShort = false,
  overNote = false,
  choosesAccount = false,
  refresh,
  onPay,
  onClose,
  onSuccess,
}: DebtPaymentModalProps): JSX.Element {
  const { t } = useLanguage();
  const [amount, setAmountState] = useState<number | null>(owed);
  const [settle, setSettle] = useState(false);
  const [reason, setReason] = useState<SettleReason>("ROUNDING");
  const [chosenAccount, setChosenAccount] = useState("");
  const mutation = useCashMutation(onPay, { onDone: onSuccess, successKey: "salePaymentAddSuccess", refresh });
  const {
    control,
    register,
    handleSubmit,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { paymentMethod: "CASH", paymentDate: toDateInputValue(new Date()), description: "" },
  });

  // Several places of the chosen kind (e.g. two banks): ask which one pays.
  const kind = watch("paymentMethod") === "CASH" ? "CASH" : "NON_CASH";
  const { data: sources } = useCashSources(choosesAccount);
  const accounts = (sources?.accounts ?? []).filter((a) => a.kind === kind);
  const account = accounts.find((a) => a.uuid === chosenAccount) ?? accounts.find((a) => a.isDefault);

  const { roundingLimit } = moneySettings();
  const paid = amount ?? 0;
  const difference = Math.round((owed - paid) * 100) / 100;
  // Less than one rupiah can't be paid: the server settles it by itself.
  const isShort = difference >= 1;
  const isOver = difference <= -1;
  const needsNote = isOver && overNote;
  const overLimit = isOver && !overNote && -difference > roundingLimit;
  const shortLimit = isShort && limitShort && difference > roundingLimit;
  const mayDiffer = (isShort || (isOver && !overNote)) && !overLimit && !shortLimit;
  const settled = settle && mayDiffer;
  const blocked = (paid <= 0 && !settled) || (isOver && !settled && !needsNote);
  const left = settled || isOver ? 0 : Math.max(0, difference);

  // Another amount is another difference: it has to be agreed to again.
  function setAmount(value: number | null): void {
    setAmountState(value);
    setSettle(false);
    clearErrors("description");
  }

  function submit(v: FormValues): void {
    if (needsNote && !v.description) {
      setError("description", { message: t.paymentNoteRequired }, { shouldFocus: true });
      return;
    }
    mutation.mutate({
      amount: paid,
      ...(settled && { settleAs: isShort ? reason : "ROUNDING" }),
      paymentMethod: v.paymentMethod,
      paymentDate: v.paymentDate,
      description: v.description || undefined,
      ...(choosesAccount && { accountUuid: account?.uuid }),
    });
  }

  return (
    <CashDialog
      icon={icon}
      title={t.salePaymentAdd}
      isPending={mutation.isPending}
      submitDisabled={blocked}
      onSubmit={handleSubmit(submit)}
      onClose={onClose}
    >
      <div className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{reference}</div>

      <CashField id="pay-method" label={t.salePaymentMethodLabel}>
        <Controller
          control={control}
          name="paymentMethod"
          render={({ field }) => (
            <Choices
              label={t.salePaymentMethodLabel}
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: "CASH", label: t.salePaymentMethodCash },
                { value: "TRANSFER", label: t.salePaymentMethodTransfer },
              ]}
            />
          )}
        />
      </CashField>

      {choosesAccount && accounts.length > 1 && (
        <CashField id="pay-account" label={t.cashPaidFrom}>
          <Combobox
            value={account?.uuid ?? ""}
            onValueChange={setChosenAccount}
            options={accounts.map((a) => ({ value: a.uuid, label: a.name }))}
            className="rounded-xl"
          />
        </CashField>
      )}

      <div className="space-y-2">
        <CashField
          id="pay-amount"
          label={t.salePaymentAmountLabel}
          error={overLimit ? t.paymentOverLimit.replace("{amount}", formatCurrency(-difference)).replace("{limit}", formatCurrency(roundingLimit)) : undefined}
        >
          <MoneyInput id="pay-amount" value={amount} onChange={setAmount} disabled={mutation.isPending} invalid={overLimit} autoFocus />
        </CashField>
        {(isShort || isOver) && (
          <button type="button" onClick={() => setAmount(owed)} className="text-xs font-medium text-primary hover:underline">
            {t.invoicePaymentPayFull} ({formatCurrency(owed)})
          </button>
        )}
      </div>

      {needsNote && (
        <div className="rounded-xl border border-primary/40 bg-primary/5 px-3 py-3 text-sm">
          <p className="font-medium text-foreground">{t.paymentOverDebt.replace("{amount}", formatCurrency(-difference))}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t.paymentOverDebtHint}</p>
        </div>
      )}

      {(mayDiffer || shortLimit) && (
        <div className={cn("space-y-3 rounded-xl border px-3 py-3 transition-colors", settled ? "border-primary/40 bg-primary/5" : "border-border")}>
          <label className={cn("flex items-start gap-2.5 text-sm", shortLimit ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
            <Checkbox checked={settled} disabled={shortLimit} onChange={(e) => setSettle(e.target.checked)} className="mt-0.5" />
            <span>
              <span className="font-medium text-foreground">{isOver ? t.paymentAcceptOver : t.paymentSettle}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {(shortLimit ? t.paymentShortLimit : isOver ? t.paymentAcceptOverHint : t.paymentSettleHint)
                  .replace("{amount}", formatCurrency(Math.abs(difference)))
                  .replace("{limit}", formatCurrency(roundingLimit))}
              </span>
            </span>
          </label>
          {settled && isShort && (
            <Choices
              label={t.paymentReason}
              value={reason}
              onChange={setReason}
              options={[
                { value: "ROUNDING", label: t.paymentRounding },
                { value: "DISCOUNT", label: t.paymentDiscount },
              ]}
            />
          )}
        </div>
      )}

      <div className="space-y-1 rounded-lg bg-muted/40 px-3 py-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">{t.saleRemaining}</span>
          <span className="font-medium tabular-nums text-foreground">{formatCurrency(owed)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">{t.salePaymentAfterLabel}</span>
          <span className="font-medium tabular-nums text-foreground">{formatCurrency(left)}</span>
        </div>
      </div>

      <CashField id="pay-date" label={t.salePaymentDateLabel} error={errors.paymentDate?.message}>
        <Controller
          control={control}
          name="paymentDate"
          render={({ field }) => (
            <DateInput id="pay-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} className="rounded-xl" />
          )}
        />
      </CashField>
      <CashField id="pay-note" label={needsNote ? t.paymentNoteOver : t.cashNote} error={errors.description?.message}>
        <Textarea
          id="pay-note"
          rows={2}
          placeholder={needsNote ? t.paymentNoteOverPlaceholder : undefined}
          className="resize-none rounded-xl"
          {...register("description")}
        />
      </CashField>
    </CashDialog>
  );
}

interface ChoicesProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}

function Choices<T extends string>({ label, value, onChange, options }: ChoicesProps<T>): JSX.Element {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-xl border py-2.5 text-sm font-medium transition-colors",
            value === o.value
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
