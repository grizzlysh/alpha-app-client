import type { JSX } from "react";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing, LockKeyhole, MoreVertical, Pencil, Plus, Power, Tags, Trash2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useCashCategories } from "@/hooks/useCashQueries";
import { useLanguage } from "@/hooks/useLanguage";
import { createCashCategory, deleteCashCategory, updateCashCategory } from "@/service/cashService";
import type { CashCategory, CashEntryType, UpdateCashCategoryPayload } from "@/types/cash";
import { cn } from "@/utils/cn";
import { CashDialog, CashField } from "./CashDialog";

type ModalState = { type: CashEntryType; category?: CashCategory } | null;

export function CashCategoriesTab(): JSX.Element {
  const { t } = useLanguage();
  const { data: categories = [] } = useCashCategories();
  const [modal, setModal] = useState<ModalState>(null);
  const update = useCashMutation((v: { uuid: string; payload: UpdateCashCategoryPayload }) => updateCashCategory(v.uuid, v.payload));
  const remove = useCashMutation(deleteCashCategory, { successKey: "cashDeleted" });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {(["OUT", "IN"] as const).map((type) => (
        <Card key={type} className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <h3 className="font-semibold text-foreground">{type === "OUT" ? t.cashCategoriesExpense : t.cashCategoriesIncome}</h3>
            <Button variant="success" size="sm" className="gap-2 rounded-xl" onClick={() => setModal({ type })}>
              <Plus className="h-4 w-4" />
              {t.cashCategoryAdd}
            </Button>
          </div>
          <ul className="divide-y divide-border text-sm">
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <li key={c.uuid} className={cn("flex items-center gap-3 px-5 py-2.5", !c.isActive && "opacity-60")}>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-foreground">
                      {c.name}
                      {!c.isActive && <StatusBadge status="INACTIVE" label={t.cashInactive} />}
                    </p>
                    {c.managerOnly && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <LockKeyhole className="h-3 w-3" aria-hidden />
                        {t.cashManagerOnly}
                      </p>
                    )}
                    {c.reminderDay !== null && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <BellRing className="h-3 w-3" aria-hidden />
                        {t.cashReminderEvery.replace("{day}", String(c.reminderDay))}
                      </p>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={t.toolbarMoreActions} className="h-8 w-8 rounded-lg">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44 rounded-xl">
                      <DropdownMenuItem onSelect={() => setModal({ type, category: c })} className="gap-2.5 rounded-lg">
                        <Pencil className="h-4 w-4 text-muted-foreground" /> {t.cashCategoryEdit}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => update.mutate({ uuid: c.uuid, payload: { isActive: !c.isActive } })}
                        className="gap-2.5 rounded-lg"
                      >
                        <Power className="h-4 w-4 text-muted-foreground" /> {c.isActive ? t.cashDeactivate : t.cashActivate}
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => remove.mutate(c.uuid)} className="gap-2.5 rounded-lg text-destructive">
                        <Trash2 className="h-4 w-4" /> {t.cashDelete}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
          </ul>
        </Card>
      ))}
      {modal && <CategoryFormModal {...modal} onClose={() => setModal(null)} />}
    </div>
  );
}

const makeSchema = (t: Translations) =>
  z.object({
    name: z.string().trim().min(1, t.cashNameRequired).max(60),
    reminderDay: z.string().refine((v) => v === "" || (/^\d{1,2}$/.test(v) && Number(v) >= 1 && Number(v) <= 31), t.cashReminderInvalid),
    managerOnly: z.boolean(),
  });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

function CategoryFormModal({ type, category, onClose }: NonNullable<ModalState> & { onClose: () => void }): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation(
    (v: FormValues) => {
      const payload = { name: v.name, reminderDay: v.reminderDay ? Number(v.reminderDay) : null, managerOnly: v.managerOnly };
      return category ? updateCashCategory(category.uuid, payload) : createCashCategory({ ...payload, type });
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
    defaultValues: { name: category?.name ?? "", reminderDay: category?.reminderDay ? String(category.reminderDay) : "", managerOnly: category?.managerOnly ?? false },
  });
  return (
    <CashDialog
      icon={Tags}
      title={`${category ? t.cashCategoryEdit : t.cashCategoryAdd} · ${type === "OUT" ? t.cashExpense : t.cashIncome}`}
      isPending={mutation.isPending}
      onSubmit={handleSubmit((v) => mutation.mutate(v))}
      onClose={onClose}
    >
      <CashField id="cash-category-name" label={t.cashName} error={errors.name?.message}>
        <Input id="cash-category-name" className="rounded-xl" {...register("name")} />
      </CashField>
      {type === "OUT" && (
        <CashField id="cash-category-reminder" label={t.cashReminder} error={errors.reminderDay?.message} hint={t.cashReminderHint}>
          <Input id="cash-category-reminder" inputMode="numeric" maxLength={2} className="rounded-xl" {...register("reminderDay")} />
        </CashField>
      )}
      <Controller
        control={control}
        name="managerOnly"
        render={({ field }) => (
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="mt-0.5" />
            <span>
              <span className="font-medium text-foreground">{t.cashManagerOnly}</span>
              <span className="block text-xs text-muted-foreground">{t.cashManagerOnlyHint}</span>
            </span>
          </label>
        )}
      />
    </CashDialog>
  );
}
