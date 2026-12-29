import type { JSX } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { HandCoins } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AmountInput } from "@/components/shifts/AmountInput";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useCashSources } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { createPayable, updatePayable } from "@/service/payableService";
import type { Payable } from "@/types/payable";
import { toDateInputValue } from "@/utils/dateHelpers";
import { CashDialog, CashField } from "./CashDialog";
import { kindLabel } from "./cashLabels";

const makeSchema = (t: Translations) =>
  z
    .object({
      lender: z.string().trim().min(1, t.payableNameRequired).max(120),
      amount: z.number().positive(t.cashAmountRequired),
      received: z.number(),
      accountUuid: z.string(),
      debtDate: z.string().min(1, t.receivableDateRequired),
      dueDate: z.string(),
      description: z.string().trim().max(500),
    })
    .refine((v) => v.received <= v.amount, { message: t.payableReceivedTooMuch, path: ["received"] })
    .refine((v) => v.received <= 0 || v.accountUuid, { message: t.cashPlaceRequired, path: ["accountUuid"] })
    .refine((v) => !v.dueDate || v.dueDate >= v.debtDate, { message: t.receivableDueTooEarly, path: ["dueDate"] });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

interface PayableFormModalProps {
  /** A debt to change; omitted = a new one. */
  payable?: Payable;
  onClose: () => void;
}

/** Enters (or corrects) a debt that is not a supplier invoice, with the money that came in with it. */
export function PayableFormModal({ payable, onClose }: PayableFormModalProps): JSX.Element {
  const { t } = useLanguage();
  const hasPayments = !!payable && payable.paymentStatus !== "UNPAID";
  const { data: sources } = useCashSources(!payable);
  const mutation = useCashMutation(
    (v: FormValues) => {
      const shared = { lender: v.lender, debtDate: v.debtDate };
      return payable
        ? updatePayable(payable.uuid, {
            ...shared,
            ...(!hasPayments && { amount: v.amount }),
            dueDate: v.dueDate || null,
            description: v.description || null,
          })
        : createPayable({
            ...shared,
            amount: v.amount,
            dueDate: v.dueDate || undefined,
            description: v.description || undefined,
            ...(v.received > 0 && { received: { amount: v.received, accountUuid: v.accountUuid } }),
          });
    },
    { onDone: onClose }
  );
  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: {
      lender: payable?.name ?? "",
      amount: payable?.amount ?? 0,
      received: 0,
      accountUuid: "",
      debtDate: toDateInputValue(payable ? new Date(payable.debtDate) : new Date()),
      dueDate: payable?.dueDate ? toDateInputValue(new Date(payable.dueDate)) : "",
      description: payable?.description ?? "",
    },
  });

  return (
    <CashDialog
      icon={HandCoins}
      title={payable ? t.payableEdit : t.payableAddTitle}
      description={payable ? undefined : t.payableAddDesc}
      isPending={mutation.isPending}
      onSubmit={handleSubmit((v) => mutation.mutate(v))}
      onClose={onClose}
    >
      <CashField id="payable-lender" label={t.payableName} error={errors.lender?.message}>
        <Input id="payable-lender" maxLength={120} placeholder={t.payableNamePlaceholder} className="rounded-xl" {...register("lender")} />
      </CashField>
      <CashField id="payable-amount" label={t.payableAmount} error={errors.amount?.message} hint={hasPayments ? t.receivableAmountLocked : undefined}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput id="payable-amount" value={field.value} onChange={field.onChange} disabled={hasPayments} invalid={!!errors.amount} />
          )}
        />
      </CashField>
      {!payable && (
        <CashField id="payable-received" label={t.payableReceived} error={errors.received?.message} hint={t.payableReceivedHint}>
          <Controller
            control={control}
            name="received"
            render={({ field }) => <AmountInput id="payable-received" value={field.value} onChange={field.onChange} invalid={!!errors.received} />}
          />
        </CashField>
      )}
      {!payable && watch("received") > 0 && (
        <CashField id="payable-place" label={t.cashReceivedIn} error={errors.accountUuid?.message}>
          <Controller
            control={control}
            name="accountUuid"
            render={({ field }) => (
              <Combobox
                value={field.value}
                onValueChange={field.onChange}
                options={(sources?.accounts ?? []).map((a) => ({ value: a.uuid, label: `${a.name} · ${kindLabel(a.kind, t)}` }))}
                placeholder={t.cashPlaceRequired}
                className="rounded-xl"
              />
            )}
          />
        </CashField>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CashField id="payable-date" label={t.receivableDate} error={errors.debtDate?.message}>
          <Controller
            control={control}
            name="debtDate"
            render={({ field }) => (
              <DateInput id="payable-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} maxDate={new Date()} className="rounded-xl" />
            )}
          />
        </CashField>
        <CashField id="payable-due" label={t.receivableDueOptional} error={errors.dueDate?.message}>
          <Controller
            control={control}
            name="dueDate"
            render={({ field }) => <DateInput id="payable-due" value={field.value} onChange={field.onChange} onBlur={field.onBlur} className="rounded-xl" />}
          />
        </CashField>
      </div>
      <CashField id="payable-note" label={t.cashNote}>
        <Textarea id="payable-note" rows={2} maxLength={500} placeholder={t.payableNotePlaceholder} className="resize-none rounded-xl" {...register("description")} />
      </CashField>
    </CashDialog>
  );
}
