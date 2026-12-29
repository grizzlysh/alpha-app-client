export { formatDate } from "@/utils/dateHelpers";
import type { Translations } from "@/configs/i18n";
import type { Parameter } from "@/types/parameters";
import { isNameCase, type NameCase } from "@/utils/nameFormat";
import { formatCurrency, type MoneySettings } from "@/utils/money";
import { isMedicineNameFormat, type MedicineNameFormat } from "@/utils/medicineName";
import { isPatientCareMode, PATIENT_CARE_MODE_KEY, type PatientCareMode } from "@/utils/patientCare";

export const patientCareLabel = (mode: PatientCareMode, t: Translations): string =>
  ({ PHARMACY_ONLY: t.patientCarePharmacyOnly, HEALTH_CHECK: t.patientCareHealthCheck, CLINIC: t.patientCareClinic })[mode];

export const nameCaseLabel = (mode: NameCase, t: Translations): string =>
  ({ UPPER: t.nameCaseUpper, TITLE: t.nameCaseTitle, LOWER: t.nameCaseLower, AS_TYPED: t.nameCaseAsTyped })[mode];

export const medicineNameFormatLabel = (format: MedicineNameFormat, t: Translations): string =>
  ({
    NAME_STRENGTH_SHAPE: t.medicineFormatNameStrengthShape,
    NAME_SHAPE_STRENGTH: t.medicineFormatNameShapeStrength,
    NAME_STRENGTH: t.medicineFormatNameStrength,
  })[format];

export interface ParamChoice {
  value: string;
  label: string;
}

/** The values a parameter can take, for a drop-down; null when it is free text or a number. */
export function paramChoices({ key, dataType }: Pick<Parameter, "key" | "dataType">, t: Translations): ParamChoice[] | null {
  if (dataType === "BOOLEAN") {
    return [
      { value: "true", label: t.paramValueOn },
      { value: "false", label: t.paramValueOff },
    ];
  }
  switch (key) {
    case "DEFAULT_LANGUAGE":
      return [
        { value: "id", label: "Bahasa Indonesia" },
        { value: "en", label: "English" },
      ];
    case "DEFAULT_TIMEZONE":
      return [
        { value: "Asia/Jakarta", label: t.paramTimezoneWib },
        { value: "Asia/Makassar", label: t.paramTimezoneWita },
        { value: "Asia/Jayapura", label: t.paramTimezoneWit },
      ];
    case "DEFAULT_CURRENCY":
      return [{ value: "IDR", label: t.paramCurrencyIdr }];
    case "CURRENCY_THOUSAND_SEPARATOR":
      return [
        { value: "DOT", label: `${t.paramSeparatorDot} (200.313)` },
        { value: "COMMA", label: `${t.paramSeparatorComma} (200,313)` },
      ];
    case "CURRENCY_DECIMAL_SEPARATOR":
      return [
        { value: "COMMA", label: `${t.paramSeparatorComma} (1.250,50)` },
        { value: "DOT", label: `${t.paramSeparatorDot} (1,250.50)` },
      ];
    case "CURRENCY_DECIMAL_DIGITS":
      return ["0", "1", "2"].map((n) => ({ value: n, label: n === "0" ? t.paramDecimalsNone : t.paramDecimals.replace("{n}", n) }));
    default:
      return null;
  }
}

/** Parameters that hold an amount in rupiah. */
export const isMoneyParam = (key: string): boolean =>
  ["PAYMENT_ROUNDING_LIMIT", "CASHIER_SHIFT_OPENING_CASH", "CASHIER_SHIFT_DIFFERENCE_TOLERANCE"].includes(key);

/** The money settings after one of their parameters changed; null when it isn't one. */
export function changedMoneySettings(key: string, value: string, now: MoneySettings): MoneySettings | null {
  switch (key) {
    case "CURRENCY_THOUSAND_SEPARATOR":
      return { ...now, thousandSeparator: value === "COMMA" ? "COMMA" : "DOT" };
    // The two are never the same: the server changes the other one along.
    case "CURRENCY_DECIMAL_SEPARATOR":
      return { ...now, thousandSeparator: value === "COMMA" ? "DOT" : "COMMA" };
    case "CURRENCY_DECIMAL_DIGITS":
      return { ...now, decimalDigits: Number(value) };
    case "PAYMENT_ROUNDING_LIMIT":
      return { ...now, roundingLimit: Number(value) };
    default:
      return null;
  }
}

/** A parameter's value as shown in the list (choice parameters get their label). */
export function displayParamValue(parameter: Pick<Parameter, "key" | "value" | "dataType">, t: Translations): string {
  const { key, value } = parameter;
  if (key === "NAME_DISPLAY_CASE" && isNameCase(value)) return nameCaseLabel(value, t);
  if (key === "MEDICINE_NAME_FORMAT" && isMedicineNameFormat(value)) return medicineNameFormatLabel(value, t);
  if (key === PATIENT_CARE_MODE_KEY && isPatientCareMode(value)) return patientCareLabel(value, t);
  if (isMoneyParam(key)) return formatCurrency(Number(value));
  return paramChoices(parameter, t)?.find((c) => c.value === value)?.label ?? value;
}
