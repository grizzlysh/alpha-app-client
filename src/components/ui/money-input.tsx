import type { JSX, KeyboardEventHandler, Ref } from "react";
import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/utils/cn";
import { formatAmount, moneySettings, parseNumber, readTypedAmount, roundTo } from "@/utils/money";

interface MoneyInputProps {
  id?: string;
  /** null = nothing filled in. */
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
  /** Leaves out the "Rp" in front, for tight places. */
  bare?: boolean;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  onBlur?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/**
 * An amount in rupiah, written with the pharmacy's separators while typing.
 * Decimals the pharmacy hides stay in the value until the user changes it.
 */
export function MoneyInput({
  id,
  value,
  onChange,
  placeholder = "0",
  disabled,
  readOnly,
  invalid = false,
  autoFocus,
  ariaLabel,
  bare = false,
  className,
  inputRef,
  onBlur,
  onKeyDown,
}: MoneyInputProps): JSX.Element {
  const ref = useRef<HTMLInputElement>(null);
  useImperativeHandle(inputRef, () => ref.current as HTMLInputElement);
  // What the user is typing ("1.250," has no number of its own yet); void once the value changes elsewhere.
  const [draft, setDraft] = useState<{ text: string; value: number | null } | null>(null);
  const caret = useRef<number | null>(null);
  const text = draft && draft.value === value ? draft.text : value === null ? "" : formatAmount(value);

  useLayoutEffect(() => {
    if (caret.current === null) return;
    ref.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const input = (
    <input
      ref={ref}
      id={id}
      type="text"
      inputMode={moneySettings().decimalDigits > 0 ? "decimal" : "numeric"}
      autoComplete="off"
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-invalid={invalid}
      onChange={(e) => {
        const typed = readTypedAmount(e.target.value, e.target.selectionStart ?? e.target.value.length, text);
        caret.current = typed.caret;
        setDraft({ text: typed.text, value: typed.value });
        if (typed.value !== value) onChange(typed.value);
      }}
      onPaste={(e) => {
        const pasted = parseNumber(e.clipboardData.getData("text"));
        e.preventDefault();
        if (pasted === undefined || disabled || readOnly) return;
        setDraft(null);
        onChange(roundTo(Math.abs(pasted), moneySettings().decimalDigits));
      }}
      onBlur={() => {
        setDraft(null);
        onBlur?.();
      }}
      onKeyDown={onKeyDown}
      className={cn(
        "w-full bg-background font-medium tabular-nums text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary disabled:cursor-not-allowed disabled:opacity-60",
        bare ? "rounded border px-1.5 py-0.5" : "rounded-xl border py-2.5 pl-11 pr-4 text-base",
        invalid ? "border-destructive" : "border-border",
        className
      )}
    />
  );
  if (bare) return input;
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">Rp</span>
      {input}
    </div>
  );
}
