import type { JSX } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftRight } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AmountInput } from "@/components/shifts/AmountInput";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { Textarea } from "@/components/ui/textarea";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { createCashTransfer } from "@/service/cashService";
import type { CashAccount } from "@/types/cash";
import { toDateInputValue } from "@/utils/dateHelpers";
import { CashDialog, CashField } from "./CashDialog";
import { formatCurrency } from "./cashLabels";

const makeSchema = (t: Translations) =>
  z
    .object({
      fromUuid: z.string().min(1, t.cashPlaceRequired),
      toUuid: z.string().min(1, t.cashPlaceRequired),
      amount: z.number().positive(t.cashAmountRequired),
      date: z.string().min(1),
      note: z.string().trim().max(500),
    })
    .refine((v) => v.fromUuid !== v.toUuid, { message: t.cashTwoPlaces, path: ["toUuid"] });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

interface CashTransferModalProps {
  accounts: CashAccount[];
  onClose: () => void;
}

export function CashTransferModal({ accounts, onClose }: CashTransferModalProps): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation(createCashTransfer, { onDone: onClose });
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { fromUuid: "", toUuid: "", amount: 0, date: toDateInputValue(new Date()), note: "" },
  });
  const options = accounts.filter((a) => a.isActive).map((a) => ({ value: a.uuid, label: `${a.name} · ${formatCurrency(a.balance)}` }));

  return (
    <CashDialog
      icon={ArrowLeftRight}
      title={t.cashTransfer}
      isPending={mutation.isPending}
      onSubmit={handleSubmit((v) => mutation.mutate({ ...v, note: v.note || undefined }))}
      onClose={onClose}
    >
      {(["fromUuid", "toUuid"] as const).map((name) => (
        <CashField key={name} id={`cash-${name}`} label={name === "fromUuid" ? t.cashFrom : t.cashTo} error={errors[name]?.message}>
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <Combobox value={field.value} onValueChange={field.onChange} options={options} placeholder={t.cashPlaceRequired} className="rounded-xl" />
            )}
          />
        </CashField>
      ))}
      <CashField id="cash-transfer-amount" label={t.cashAmount} error={errors.amount?.message}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput id="cash-transfer-amount" value={field.value} onChange={field.onChange} invalid={!!errors.amount} />
          )}
        />
      </CashField>
      <CashField id="cash-transfer-date" label={t.cashDate}>
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <DateInput id="cash-transfer-date" value={field.value} onChange={field.onChange} maxDate={new Date()} className="rounded-xl" />
          )}
        />
      </CashField>
      <CashField id="cash-transfer-note" label={t.cashNote}>
        <Textarea id="cash-transfer-note" rows={2} className="rounded-xl" {...register("note")} />
      </CashField>
    </CashDialog>
  );
}
