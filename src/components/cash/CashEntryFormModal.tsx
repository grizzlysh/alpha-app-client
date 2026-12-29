import type { JSX } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Info } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AmountInput } from "@/components/shifts/AmountInput";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { Textarea } from "@/components/ui/textarea";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useCashCategories, useCashSources } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { createCashEntry } from "@/service/cashService";
import type { CashEntryType } from "@/types/cash";
import { toDateInputValue } from "@/utils/dateHelpers";
import { CashDialog, CashField } from "./CashDialog";
import { kindLabel } from "./cashLabels";

/** Marks a place in the list that is a till (the rest is its shift). */
const TILL = "till:";

const makeSchema = (t: Translations, choosesPlace: boolean) =>
  z.object({
    categoryUuid: z.string().min(1, t.cashCategoryPlaceholder),
    amount: z.number().positive(t.cashAmountRequired),
    date: z.string().min(1),
    place: choosesPlace ? z.string().min(1, t.cashPlaceRequired) : z.string(),
    note: z.string().trim().max(500),
  });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

interface CashEntryFormModalProps {
  type: CashEntryType;
  /** Opened at the till: that till is chosen to begin with. */
  tillShiftUuid?: string;
  onClose: () => void;
}

/**
 * Records income or an expense. Managers choose the place; other staff use
 * their own till (shifts on) or the pharmacy's cash, which the server decides.
 */
export function CashEntryFormModal({ type, tillShiftUuid, onClose }: CashEntryFormModalProps): JSX.Element {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const { data: categories = [] } = useCashCategories(type);
  const { data: sources } = useCashSources();
  const mutation = useCashMutation(createCashEntry, { onDone: onClose });
  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t, canManage)),
    defaultValues: { categoryUuid: "", amount: 0, date: toDateInputValue(new Date()), place: tillShiftUuid ? TILL + tillShiftUuid : "", note: "" },
  });

  const isExpense = type === "OUT";
  const place = watch("place");
  const tills = sources?.shiftEnabled ? sources.tills : [];
  const places = [
    ...(sources?.accounts ?? []).map((a) => ({ value: a.uuid, label: `${a.name} · ${kindLabel(a.kind, t)}` })),
    ...tills.map((till) => ({ value: TILL + till.shiftUuid, label: `${t.cashTill} · ${till.cashier}` })),
  ];
  const usesOwnTill = !canManage && !!sources?.shiftEnabled;
  const needsShift = usesOwnTill && !sources?.tills.some((till) => till.isMine);
  // Cash enters or leaves a till the moment it is recorded, so there is no date to choose.
  const showDate = !usesOwnTill && !place.startsWith(TILL);

  function submit(v: FormValues): void {
    const till = v.place.startsWith(TILL);
    mutation.mutate({
      type,
      categoryUuid: v.categoryUuid,
      amount: v.amount,
      note: v.note || undefined,
      ...(showDate && { date: v.date }),
      ...(canManage && (till ? { shiftUuid: v.place.slice(TILL.length) } : { accountUuid: v.place })),
    });
  }

  return (
    <CashDialog
      icon={isExpense ? ArrowUpRight : ArrowDownLeft}
      title={isExpense ? t.cashAddExpense : t.cashAddIncome}
      isPending={mutation.isPending}
      submitDisabled={needsShift}
      onSubmit={handleSubmit(submit)}
      onClose={onClose}
    >
      {!canManage && sources && (
        <p className="flex items-start gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
          {needsShift
            ? t.cashNeedShift
            : usesOwnTill
              ? isExpense ? t.cashFromYourTill : t.cashIntoYourTill
              : isExpense ? t.cashFromCash : t.cashIntoCash}
        </p>
      )}
      <CashField id="cash-category" label={t.cashCategory} error={errors.categoryUuid?.message}>
        <Controller
          control={control}
          name="categoryUuid"
          render={({ field }) => (
            <Combobox
              value={field.value}
              onValueChange={field.onChange}
              options={categories.filter((c) => c.isActive).map((c) => ({ value: c.uuid, label: c.name }))}
              placeholder={t.cashCategoryPlaceholder}
              className="rounded-xl"
            />
          )}
        />
      </CashField>
      <CashField id="cash-amount" label={t.cashAmount} error={errors.amount?.message}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => <AmountInput id="cash-amount" value={field.value} onChange={field.onChange} invalid={!!errors.amount} />}
        />
      </CashField>
      {canManage && (
        <CashField id="cash-place" label={isExpense ? t.cashPaidFrom : t.cashReceivedIn} error={errors.place?.message}>
          <Controller
            control={control}
            name="place"
            render={({ field }) => (
              <Combobox value={field.value} onValueChange={field.onChange} options={places} placeholder={t.cashPlaceRequired} className="rounded-xl" />
            )}
          />
        </CashField>
      )}
      {showDate && (
        <CashField id="cash-date" label={t.cashDate}>
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <DateInput id="cash-date" value={field.value} onChange={field.onChange} maxDate={new Date()} className="rounded-xl" />
            )}
          />
        </CashField>
      )}
      <CashField id="cash-note" label={t.cashNote}>
        <Textarea id="cash-note" rows={2} placeholder={isExpense ? t.cashNotePlaceholder : t.cashIncomeNotePlaceholder} className="rounded-xl" {...register("note")} />
      </CashField>
    </CashDialog>
  );
}
