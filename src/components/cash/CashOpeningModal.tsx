import type { JSX } from "react";
import { useState } from "react";
import { Landmark } from "lucide-react";

import { AmountInput } from "@/components/shifts/AmountInput";
import { useCashMutation } from "@/hooks/useCashMutation";
import { useLanguage } from "@/hooks/useLanguage";
import { setCashOpeningBalance } from "@/service/cashService";
import type { CashAccount } from "@/types/cash";
import { CashDialog, CashField } from "./CashDialog";

interface CashOpeningModalProps {
  account: CashAccount;
  onClose: () => void;
}

/** Fills in (or later corrects) what an account held when the cash book started. */
export function CashOpeningModal({ account, onClose }: CashOpeningModalProps): JSX.Element {
  const { t } = useLanguage();
  const [amount, setAmount] = useState(account.openingBalance);
  const mutation = useCashMutation((value: number) => setCashOpeningBalance(account.uuid, value), { onDone: onClose });
  return (
    <CashDialog
      icon={Landmark}
      title={`${t.cashOpeningBalance} · ${account.name}`}
      isPending={mutation.isPending}
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate(amount);
      }}
      onClose={onClose}
    >
      <CashField id="cash-opening" label={t.cashAmount} hint={account.openingAt ? t.cashOpeningEditHint : t.cashOpeningHint}>
        <AmountInput id="cash-opening" value={amount} onChange={setAmount} autoFocus />
      </CashField>
    </CashDialog>
  );
}
