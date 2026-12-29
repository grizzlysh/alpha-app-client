import type { JSX } from "react";

import { MoneyInput } from "@/components/ui/money-input";

interface AmountInputProps {
  id: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
}

/** A MoneyInput for forms where empty simply means 0. */
export function AmountInput({ value, onChange, ...rest }: AmountInputProps): JSX.Element {
  return <MoneyInput {...rest} value={value || null} onChange={(v) => onChange(v ?? 0)} />;
}
