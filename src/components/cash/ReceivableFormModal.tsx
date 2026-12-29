import type { JSX } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { HandCoins } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { z } from "zod";

import { AmountInput } from "@/components/shifts/AmountInput";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { Textarea } from "@/components/ui/textarea";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { useNameFormat } from "@/hooks/useNameFormat";
import { getCustomersDropdown } from "@/service/customerService";
import { createReceivable, updateReceivable } from "@/service/receivableService";
import type { RootState } from "@/store";
import type { Receivable } from "@/types/receivable";
import { toDateInputValue } from "@/utils/dateHelpers";
import { CashDialog, CashField } from "./CashDialog";

const makeSchema = (t: Translations) =>
  z
    .object({
      customerUuid: z.string().min(1, t.receivableCustomerRequired),
      amount: z.number().positive(t.cashAmountRequired),
      debtDate: z.string().min(1, t.receivableDateRequired),
      dueDate: z.string(),
      description: z.string().trim().max(500),
    })
    .refine((v) => !v.dueDate || v.dueDate >= v.debtDate, { message: t.receivableDueTooEarly, path: ["dueDate"] });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

interface ReceivableFormModalProps {
  /** An old debt to change; omitted = a new one. */
  receivable?: Receivable;
  onClose: () => void;
}

/** Enters (or corrects) money a customer already owed before the app. */
export function ReceivableFormModal({ receivable, onClose }: ReceivableFormModalProps): JSX.Element {
  const { t } = useLanguage();
  const fmt = useNameFormat();
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const hasPayments = !!receivable && receivable.paymentStatus !== "UNPAID";
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers-dropdown", { pharmacyUuid }],
    queryFn: () => getCustomersDropdown(),
    enabled: !receivable,
    select: (res) => (res.data ?? []).filter((c) => !c.isWalkIn),
  });
  const mutation = useCashMutation(
    (v: FormValues) => {
      const shared = { debtDate: v.debtDate, ...(!hasPayments && { amount: v.amount }) };
      return receivable
        ? updateReceivable(receivable.uuid, { ...shared, dueDate: v.dueDate || null, description: v.description || null })
        : createReceivable({ ...shared, amount: v.amount, customerUuid: v.customerUuid, dueDate: v.dueDate || undefined, description: v.description || undefined });
    },
    { onDone: onClose }
  );
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: {
      // The customer of a saved debt is shown, not changed.
      customerUuid: receivable ? receivable.uuid : "",
      amount: receivable?.amount ?? 0,
      debtDate: toDateInputValue(receivable ? new Date(receivable.debtDate) : new Date()),
      dueDate: receivable?.dueDate ? toDateInputValue(new Date(receivable.dueDate)) : "",
      description: receivable?.description ?? "",
    },
  });

  return (
    <CashDialog
      icon={HandCoins}
      title={receivable ? t.receivableEdit : t.receivableAddTitle}
      description={receivable ? undefined : t.receivableAddDesc}
      isPending={mutation.isPending}
      onSubmit={handleSubmit((v) => mutation.mutate(v))}
      onClose={onClose}
    >
      {receivable ? (
        <div className="name-case rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{receivable.customerName}</div>
      ) : (
        <CashField id="receivable-customer" label={t.receivableCustomer} error={errors.customerUuid?.message} hint={t.receivableCustomerHint}>
          <Controller
            control={control}
            name="customerUuid"
            render={({ field }) => (
              <Combobox
                value={field.value}
                onValueChange={field.onChange}
                options={customers.map((c) => ({ value: c.uuid, label: [fmt(c.name), c.phone].filter(Boolean).join(" · ") }))}
                placeholder={isLoading ? "..." : t.receivableCustomerRequired}
                className="rounded-xl"
              />
            )}
          />
        </CashField>
      )}
      <CashField id="receivable-amount" label={t.receivableAmountLabel} error={errors.amount?.message} hint={hasPayments ? t.receivableAmountLocked : undefined}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput id="receivable-amount" value={field.value} onChange={field.onChange} disabled={hasPayments} invalid={!!errors.amount} />
          )}
        />
      </CashField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CashField id="receivable-date" label={t.receivableDate} error={errors.debtDate?.message}>
          <Controller
            control={control}
            name="debtDate"
            render={({ field }) => <DateInput id="receivable-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} className="rounded-xl" />}
          />
        </CashField>
        <CashField id="receivable-due" label={t.receivableDueOptional} error={errors.dueDate?.message}>
          <Controller
            control={control}
            name="dueDate"
            render={({ field }) => <DateInput id="receivable-due" value={field.value} onChange={field.onChange} onBlur={field.onBlur} className="rounded-xl" />}
          />
        </CashField>
      </div>
      <CashField id="receivable-note" label={t.cashNote}>
        <Textarea id="receivable-note" rows={2} maxLength={500} placeholder={t.receivableNotePlaceholder} className="resize-none rounded-xl" {...register("description")} />
      </CashField>
    </CashDialog>
  );
}
