// How money is written, following the pharmacy's CURRENCY_* settings. The
// amounts themselves are never changed: a hidden decimal stays in the data.

export interface MoneySettings {
  thousandSeparator: "DOT" | "COMMA";
  decimalDigits: number;
  /** Largest payment rounding in rupiah (PAYMENT_ROUNDING_LIMIT). */
  roundingLimit: number;
}

const DEFAULTS: MoneySettings = { thousandSeparator: "DOT", decimalDigits: 0, roundingLimit: 10_000 };

let current: MoneySettings = DEFAULTS;

/** Called by the store whenever another pharmacy or setting applies. */
export function applyMoneySettings(settings: MoneySettings | undefined): void {
  current = settings ?? DEFAULTS;
}

export const moneySettings = (): MoneySettings => current;

const thousandChar = (): string => (current.thousandSeparator === "DOT" ? "." : ",");
const decimalChar = (): string => (current.thousandSeparator === "DOT" ? "," : ".");
const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousandChar());

/** Rounds to `digits` decimals, halves away from zero; never returns -0. */
export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  const rounded = Math.round(Math.abs(value) * factor * (1 + Number.EPSILON)) / factor;
  return rounded === 0 ? 0 : Math.sign(value) * rounded;
}

/** An amount as the user sees it: with a hidden decimal, that is not the stored value. */
export const shownAmount = (value: number): number => roundTo(value, current.decimalDigits);

/** Digits with the pharmacy's separators and a fixed number of decimals (the setting's by default). */
export function formatAmount(value: number, digits = current.decimalDigits): string {
  const rounded = roundTo(Number.isFinite(value) ? value : 0, digits);
  const [whole, decimals] = Math.abs(rounded).toFixed(digits).split(".");
  return `${rounded < 0 ? "-" : ""}${group(whole)}${decimals ? decimalChar() + decimals : ""}`;
}

/** "Rp 200.313" */
export const formatCurrency = (value: number): string => `Rp ${formatAmount(value)}`;

/** A quantity or other plain number: only the decimals it has, up to `maxDigits`. */
export function formatNumber(value: number, maxDigits = 2): string {
  const text = formatAmount(value, maxDigits);
  return maxDigits > 0 ? text.replace(new RegExp(`\\${decimalChar()}?0+$`), (zeros) => (text.includes(decimalChar()) ? "" : zeros)) : text;
}

/** Numbers written as text: "1.000" / "1.250,50" (Indonesian), "1,000.5", "Rp 3.500". */
export function parseNumber(v: unknown): number | undefined {
  if (typeof v === "number") return v;
  let s = String(v ?? "").replace(/[^\d.,-]/g, "");
  if (!s) return undefined;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

// ── Typing an amount ──────────────────────────────────────────────────────────

const MAX_WHOLE_DIGITS = 12;

export interface TypedAmount {
  text: string;
  value: number | null;
  /** Where the caret belongs in `text`. */
  caret: number;
}

/**
 * Formats an amount while it is being typed. `raw` is the field's new content
 * with the caret at `caret`; `before` what it held until now.
 */
export function readTypedAmount(raw: string, caret: number, before: string): TypedAmount {
  const decimal = decimalChar();
  const allowsDecimals = current.decimalDigits > 0;
  let text = raw;
  // Either separator key starts the decimals: many number pads only have one of them.
  if (allowsDecimals && raw.length === before.length + 1 && caret === raw.length && raw.endsWith(thousandChar()) && !before.includes(decimal)) {
    text = raw.slice(0, -1) + decimal;
  }
  const split = allowsDecimals ? text.indexOf(decimal) : -1;
  const digitsOf = (s: string): string => s.replace(/\D/g, "");
  const typedWhole = digitsOf(split < 0 ? text : text.slice(0, split));
  const decimals = split < 0 ? null : digitsOf(text.slice(split)).slice(0, current.decimalDigits);
  const whole = typedWhole.replace(/^0+(?=\d)/, "").slice(0, MAX_WHOLE_DIGITS);

  if (whole === "" && !decimals) {
    const only = decimals === null ? "" : `0${decimal}`;
    return { text: only, value: only ? 0 : null, caret: only.length };
  }
  const wholeText = group(whole || "0");
  const formatted = decimals === null ? wholeText : wholeText + decimal + decimals;

  // Keep the caret behind the same digit it was behind.
  const isMark = (c: string): boolean => /\d/.test(c) || (allowsDecimals && c === decimal);
  const dropped = typedWhole.length - (typedWhole.replace(/^0+(?=\d)/, "").length);
  let marks = Math.max(0, [...text.slice(0, caret)].filter(isMark).length - dropped);
  let position = 0;
  while (position < formatted.length && marks > 0) {
    if (isMark(formatted[position])) marks--;
    position++;
  }
  return { text: formatted, value: Number(`${whole || "0"}.${decimals || "0"}`), caret: position };
}
