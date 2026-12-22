import type { JSX } from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, Pill, Stethoscope } from "lucide-react";
import { cn } from "@/utils/cn";
import { useLanguage } from "@/hooks/useLanguage";
import type { Translations } from "@/configs/i18n";
import { PATIENT_CARE_MODES, type PatientCareMode } from "@/utils/patientCare";

const MODE_CARD: Record<PatientCareMode, { icon: LucideIcon; title: keyof Translations; hint: keyof Translations }> = {
  PHARMACY_ONLY: { icon: Pill, title: "patientCarePharmacyOnly", hint: "patientCarePharmacyOnlyHint" },
  HEALTH_CHECK: { icon: Activity, title: "patientCareHealthCheck", hint: "patientCareHealthCheckHint" },
  CLINIC: { icon: Stethoscope, title: "patientCareClinic", hint: "patientCareClinicHint" },
};

export interface PatientCareModeCardsProps {
  value: string;
  onChange: (mode: PatientCareMode) => void;
  disabled?: boolean;
}

/** The three patient-service levels of an apotek, as big radio cards (icon + title + hint). */
export function PatientCareModeCards({ value, onChange, disabled = false }: PatientCareModeCardsProps): JSX.Element {
  const { t } = useLanguage();
  return (
    <div className="grid gap-2" role="radiogroup" aria-label={t.patientCareLabel}>
      {PATIENT_CARE_MODES.map((mode) => {
        const card = MODE_CARD[mode];
        const selected = value === mode;
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(mode)}
            className={cn(
              "flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-60",
              selected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:bg-muted/40"
            )}
          >
            <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", selected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
              <card.icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{t[card.title]}</span>
              <span className="block text-xs text-muted-foreground">{t[card.hint]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
