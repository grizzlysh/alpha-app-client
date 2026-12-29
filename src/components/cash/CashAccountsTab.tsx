import type { JSX } from "react";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Landmark, MoreVertical, Pencil, Plus, Power, Star, Trash2, Wallet } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AmountInput } from "@/components/shifts/AmountInput";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { Translations } from "@/configs/i18n";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { createCashAccount, deleteCashAccount, updateCashAccount } from "@/service/cashService";
import type { CashAccount, CashAccountKind, UpdateCashAccountPayload } from "@/types/cash";
import { cn } from "@/utils/cn";
import { CashDialog, CashField } from "./CashDialog";
import { CashOpeningModal } from "./CashOpeningModal";
import { formatCurrency, kindLabel } from "./cashLabels";

type ModalState = { mode: "add" } | { mode: "edit" | "opening"; account: CashAccount } | null;

/** The places money is kept: the pharmacy's own list. */
export function CashAccountsTab({ accounts }: { accounts: CashAccount[] }): JSX.Element {
  const { t } = useLanguage();
  const [modal, setModal] = useState<ModalState>(null);
  const update = useCashMutation((v: { uuid: string; payload: UpdateCashAccountPayload }) => updateCashAccount(v.uuid, v.payload));
  const remove = useCashMutation(deleteCashAccount, { successKey: "cashDeleted" });

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h3 className="font-semibold text-foreground">{t.cashTabAccounts}</h3>
        <Button variant="success" size="sm" className="gap-2 rounded-xl" onClick={() => setModal({ mode: "add" })}>
          <Plus className="h-4 w-4" />
          {t.cashAccountAdd}
        </Button>
      </div>
      <ul className="divide-y divide-border text-sm">
        {accounts.map((a) => (
          <li key={a.uuid} className={cn("flex items-center gap-3 px-5 py-3", !a.isActive && "opacity-60")}>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium text-foreground">
                {a.name}
                {a.isDefault && <StatusBadge status="ACTIVE" label={t.cashDefault} />}
                {!a.isActive && <StatusBadge status="INACTIVE" label={t.cashInactive} />}
              </p>
              <p className="text-xs text-muted-foreground">
                {kindLabel(a.kind, t)}
                {a.isDefault && ` · ${a.kind === "CASH" ? t.cashDefaultCashHint : t.cashDefaultNonCashHint}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {t.cashOpeningBalance}: {a.openingAt ? formatCurrency(a.openingBalance) : t.cashOpeningNotSet}
              </p>
            </div>
            <span className="whitespace-nowrap font-medium tabular-nums text-foreground">{formatCurrency(a.balance)}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t.toolbarMoreActions} className="h-8 w-8 rounded-lg">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl">
                <DropdownMenuItem onSelect={() => setModal({ mode: "edit", account: a })} className="gap-2.5 rounded-lg">
                  <Pencil className="h-4 w-4 text-muted-foreground" /> {t.cashAccountEdit}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setModal({ mode: "opening", account: a })} className="gap-2.5 rounded-lg">
                  <Wallet className="h-4 w-4 text-muted-foreground" /> {t.cashOpeningBalance}
                </DropdownMenuItem>
                {!a.isDefault && (
                  <>
                    {a.isActive && (
                      <DropdownMenuItem onSelect={() => update.mutate({ uuid: a.uuid, payload: { isDefault: true } })} className="gap-2.5 rounded-lg">
                        <Star className="h-4 w-4 text-muted-foreground" /> {t.cashMakeDefault}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onSelect={() => update.mutate({ uuid: a.uuid, payload: { isActive: !a.isActive } })}
                      className="gap-2.5 rounded-lg"
                    >
                      <Power className="h-4 w-4 text-muted-foreground" /> {a.isActive ? t.cashDeactivate : t.cashActivate}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => remove.mutate(a.uuid)} className="gap-2.5 rounded-lg text-destructive">
                      <Trash2 className="h-4 w-4" /> {t.cashDelete}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
      {modal?.mode === "add" && <AccountFormModal onClose={() => setModal(null)} />}
      {modal?.mode === "edit" && <AccountFormModal account={modal.account} onClose={() => setModal(null)} />}
      {modal?.mode === "opening" && <CashOpeningModal account={modal.account} onClose={() => setModal(null)} />}
    </Card>
  );
}

const makeSchema = (t: Translations) =>
  z.object({
    name: z.string().trim().min(1, t.cashNameRequired).max(60),
    kind: z.enum(["CASH", "NON_CASH"]),
    openingBalance: z.number().min(0),
  });
type FormValues = z.infer<ReturnType<typeof makeSchema>>;
const KINDS: CashAccountKind[] = ["CASH", "NON_CASH"];

function AccountFormModal({ account, onClose }: { account?: CashAccount; onClose: () => void }): JSX.Element {
  const { t } = useLanguage();
  const mutation = useCashMutation((v: FormValues) => (account ? updateCashAccount(account.uuid, { name: v.name }) : createCashAccount(v)), {
    onDone: onClose,
  });
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { name: account?.name ?? "", kind: account?.kind ?? "NON_CASH", openingBalance: 0 },
  });

  return (
    <CashDialog
      icon={Landmark}
      title={account ? t.cashAccountEdit : t.cashAccountAdd}
      isPending={mutation.isPending}
      onSubmit={handleSubmit((v) => mutation.mutate(v))}
      onClose={onClose}
    >
      <CashField id="cash-account-name" label={t.cashName} error={errors.name?.message}>
        <Input id="cash-account-name" placeholder={t.cashNamePlaceholder} className="rounded-xl" {...register("name")} />
      </CashField>
      {!account && (
        <>
          <CashField id="cash-account-kind" label={t.cashKind}>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <div role="radiogroup" aria-label={t.cashKind} className="flex gap-2">
                  {KINDS.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      role="radio"
                      aria-checked={field.value === kind}
                      onClick={() => field.onChange(kind)}
                      className={cn(
                        "flex-1 rounded-xl border py-2.5 text-sm font-medium transition-colors",
                        field.value === kind
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      {kindLabel(kind, t)}
                    </button>
                  ))}
                </div>
              )}
            />
          </CashField>
          <CashField id="cash-account-opening" label={t.cashOpeningBalance} hint={t.cashOpeningHint}>
            <Controller
              control={control}
              name="openingBalance"
              render={({ field }) => <AmountInput id="cash-account-opening" value={field.value} onChange={field.onChange} />}
            />
          </CashField>
        </>
      )}
    </CashDialog>
  );
}
