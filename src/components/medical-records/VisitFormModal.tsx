import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { FormSectionLabel } from "./FormSection";
import { LiveToastMessage } from "@/components/shared/LiveToastMessage";
import { useLanguage } from "@/hooks/useLanguage";
import { useNameFormat } from "@/hooks/useNameFormat";
import { usePatientCare } from "@/hooks/usePatientCare";
import { createVisit, updateVisit } from "@/service/medicalRecordService";
import { getDoctorsDropdown } from "@/service/doctorService";
import { getApiErrorMessage } from "@/utils/apiError";
import type { MedicalVisit, CreateVisitPayload } from "@/types/medicalRecord";

const todayStr = (): string => format(new Date(), "yyyy-MM-dd");

function buildSchema(t: { medicalRecordVisitDateRequired: string; medicalRecordVisitFutureDate: string }) {
  return z.object({
    visitDate: z
      .string()
      .min(1, t.medicalRecordVisitDateRequired)
      .refine((v) => v <= todayStr(), t.medicalRecordVisitFutureDate),
    chiefComplaint: z.string().trim().optional(),
    findings: z.string().trim().optional(),
    diagnosis: z.string().trim().optional(),
    advice: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    weightKg: z.string().trim().optional(),
    heightCm: z.string().trim().optional(),
    bloodPressure: z.string().trim().optional(),
    temperatureCelsius: z.string().trim().optional(),
    pulsePerMinute: z.string().trim().optional(),
    oxygenSaturation: z.string().trim().optional(),
    bloodGlucose: z.string().trim().optional(),
    cholesterol: z.string().trim().optional(),
    uricAcid: z.string().trim().optional(),
    doctorUuid: z.string().optional(),
  });
}

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

/** Optional health-check results, all in mg/dL. */
const LAB_FIELDS: { name: "bloodGlucose" | "cholesterol" | "uricAcid"; labelKey: "vitalBloodGlucose" | "vitalCholesterol" | "vitalUricAcid"; step: string; placeholder: string }[] = [
  { name: "bloodGlucose", labelKey: "vitalBloodGlucose", step: "1", placeholder: "100" },
  { name: "cholesterol", labelKey: "vitalCholesterol", step: "1", placeholder: "180" },
  { name: "uricAcid", labelKey: "vitalUricAcid", step: "0.1", placeholder: "5.5" },
];

export interface VisitFormModalProps {
  customerUuid: string;
  visit?: MedicalVisit;
  onClose: () => void;
  onSuccess: () => void;
}

export function VisitFormModal({
  customerUuid,
  visit,
  onClose,
  onSuccess,
}: VisitFormModalProps): JSX.Element {
  const { t, language } = useLanguage();
  const fmt = useNameFormat();
  const queryClient = useQueryClient();
  const isEdit = Boolean(visit);
  // Without a doctor's practice this is a health check: no doctor, complaint or assessment.
  const isClinic = usePatientCare().atLeast("CLINIC");

  const schema = buildSchema(t);

  function toDateStr(isoStr: string): string {
    return isoStr.substring(0, 10);
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      // A new visit is almost always today's.
      visitDate: visit ? toDateStr(visit.visitDate) : todayStr(),
      chiefComplaint: visit?.chiefComplaint ?? "",
      findings: visit?.findings ?? "",
      diagnosis: visit?.diagnosis ?? "",
      advice: visit?.advice ?? "",
      notes: visit?.notes ?? "",
      weightKg: visit?.weightKg != null ? String(visit.weightKg) : "",
      heightCm: visit?.heightCm != null ? String(visit.heightCm) : "",
      bloodPressure: visit?.bloodPressure ?? "",
      temperatureCelsius: visit?.temperatureCelsius != null ? String(visit.temperatureCelsius) : "",
      pulsePerMinute: visit?.pulsePerMinute != null ? String(visit.pulsePerMinute) : "",
      oxygenSaturation: visit?.oxygenSaturation != null ? String(visit.oxygenSaturation) : "",
      bloodGlucose: visit?.bloodGlucose != null ? String(visit.bloodGlucose) : "",
      cholesterol: visit?.cholesterol != null ? String(visit.cholesterol) : "",
      uricAcid: visit?.uricAcid != null ? String(Number(visit.uricAcid)) : "",
      doctorUuid: visit?.doctor?.uuid ?? "",
    },
  });

  useEffect(() => {
    form.reset({
      // A new visit is almost always today's.
      visitDate: visit ? toDateStr(visit.visitDate) : todayStr(),
      chiefComplaint: visit?.chiefComplaint ?? "",
      findings: visit?.findings ?? "",
      diagnosis: visit?.diagnosis ?? "",
      advice: visit?.advice ?? "",
      notes: visit?.notes ?? "",
      weightKg: visit?.weightKg != null ? String(visit.weightKg) : "",
      heightCm: visit?.heightCm != null ? String(visit.heightCm) : "",
      bloodPressure: visit?.bloodPressure ?? "",
      temperatureCelsius: visit?.temperatureCelsius != null ? String(visit.temperatureCelsius) : "",
      pulsePerMinute: visit?.pulsePerMinute != null ? String(visit.pulsePerMinute) : "",
      oxygenSaturation: visit?.oxygenSaturation != null ? String(visit.oxygenSaturation) : "",
      bloodGlucose: visit?.bloodGlucose != null ? String(visit.bloodGlucose) : "",
      cholesterol: visit?.cholesterol != null ? String(visit.cholesterol) : "",
      uricAcid: visit?.uricAcid != null ? String(Number(visit.uricAcid)) : "",
      doctorUuid: visit?.doctor?.uuid ?? "",
    });
  }, [visit, form]);

  const { data: doctorsData } = useQuery({
    queryKey: ["doctors-dropdown"],
    queryFn: () => getDoctorsDropdown(),
    staleTime: 5 * 60 * 1000,
  });

  const doctorOptions = [
    { value: "", label: `— ${t.medicalRecordVisitDoctorPlaceholder} —` },
    ...(doctorsData?.data ?? []).map((d) => ({ value: d.uuid, label: fmt(d.name, { doctor: true }) })),
  ];

  const createMutation = useMutation({
    mutationFn: (payload: CreateVisitPayload) => createVisit(customerUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medical-visits", customerUuid] });
      toast.success(
        <LiveToastMessage getMessage={(t) => t.medicalRecordVisitAddSuccess} />
      );
      onSuccess();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, language, t.unexpectedError));
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: CreateVisitPayload) =>
      updateVisit(customerUuid, visit!.uuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medical-visits", customerUuid] });
      toast.success(
        <LiveToastMessage getMessage={(t) => t.medicalRecordVisitUpdateSuccess} />
      );
      onSuccess();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, language, t.unexpectedError));
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  function labValue(raw: string | undefined, parse: (v: string) => number): number | null | undefined {
    const n = raw ? parse(raw.replace(",", ".")) : NaN;
    if (Number.isFinite(n)) return n;
    return isEdit ? null : undefined;
  }

  function onSubmit(values: FormValues): void {
    const payload: CreateVisitPayload = {
      // Noon local time, so the stored date never shifts a day across time zones.
      visitDate: new Date(`${values.visitDate}T12:00:00`).toISOString(),
      chiefComplaint: values.chiefComplaint || undefined,
      findings: values.findings || undefined,
      diagnosis: values.diagnosis || undefined,
      advice: values.advice || undefined,
      notes: values.notes || undefined,
      weightKg: values.weightKg ? parseFloat(values.weightKg) : undefined,
      heightCm: values.heightCm ? parseFloat(values.heightCm) : undefined,
      bloodPressure: values.bloodPressure || undefined,
      temperatureCelsius: values.temperatureCelsius ? parseFloat(values.temperatureCelsius) : undefined,
      pulsePerMinute: values.pulsePerMinute ? parseInt(values.pulsePerMinute, 10) : undefined,
      oxygenSaturation: values.oxygenSaturation ? parseInt(values.oxygenSaturation, 10) : undefined,
      // Lab results are optional; clearing one on edit removes it.
      bloodGlucose: labValue(values.bloodGlucose, parseInt),
      cholesterol: labValue(values.cholesterol, parseInt),
      uricAcid: labValue(values.uricAcid, parseFloat),
      doctorUuid: values.doctorUuid || undefined,
    };
    if (!isClinic) {
      payload.chiefComplaint = undefined;
      payload.findings = undefined;
      payload.diagnosis = undefined;
      payload.advice = undefined;
      payload.doctorUuid = undefined;
    }

    if (isEdit) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent className="sm:max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isClinic
              ? isEdit ? t.medicalRecordVisitEdit : t.medicalRecordVisitAdd
              : isEdit ? t.healthCheckEdit : t.healthCheckAdd}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          {/* One 4-column grid for every section so field edges line up. */}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <FormField
                control={form.control}
                name="visitDate"
                render={({ field, fieldState }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>{t.medicalRecordVisitDate}</FormLabel>
                    <FormControl>
                      <DateInput
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        maxDate={new Date()}
                        aria-invalid={!!fieldState.error}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {isClinic && (
                <FormField
                  control={form.control}
                  name="doctorUuid"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>{t.medicalRecordVisitDoctor}</FormLabel>
                      <FormControl>
                        <Combobox
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                          options={doctorOptions}
                          placeholder={t.medicalRecordVisitDoctorPlaceholder}
                          className="h-10 w-full rounded-xl text-sm"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {isClinic && (
                <FormField
                  control={form.control}
                  name="chiefComplaint"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-4">
                      <FormLabel>{t.medicalRecordVisitChiefComplaint}</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder={t.medicalRecordVisitChiefComplaintPlaceholder} rows={2} className="resize-none rounded-xl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="space-y-4">
              <FormSectionLabel>{t.medicalRecordVisitSectionExam}</FormSectionLabel>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <FormField
                  control={form.control}
                  name="bloodPressure"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.medicalRecordVisitBloodPressure}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            inputMode="text"
                            className="h-10 rounded-xl pr-14"
                            placeholder={t.medicalRecordVisitBloodPressurePlaceholder}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">mmHg</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="temperatureCelsius"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.medicalRecordVisitTemperature}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type="number"
                            step="0.1"
                            inputMode="decimal"
                            className="h-10 rounded-xl pr-14"
                            placeholder={t.medicalRecordVisitTemperaturePlaceholder}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">°C</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pulsePerMinute"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.medicalRecordVisitPulse}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type="number"
                            inputMode="decimal"
                            className="h-10 rounded-xl pr-14"
                            placeholder={t.medicalRecordVisitPulsePlaceholder}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">bpm</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="oxygenSaturation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.examSpo2}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input {...field} type="number" inputMode="numeric" min={50} max={100} className="h-10 rounded-xl pr-14" placeholder="98" />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="weightKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.medicalRecordVisitWeight}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type="number"
                            step="0.1"
                            inputMode="decimal"
                            className="h-10 rounded-xl pr-14"
                            placeholder={t.medicalRecordVisitWeightPlaceholder}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">kg</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="heightCm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.medicalRecordVisitHeight}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type="number"
                            step="0.1"
                            inputMode="decimal"
                            className="h-10 rounded-xl pr-14"
                            placeholder={t.medicalRecordVisitHeightPlaceholder}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">cm</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="space-y-4">
              <FormSectionLabel>{t.vitalSectionLab}</FormSectionLabel>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {LAB_FIELDS.map((lab) => (
                  <FormField
                    key={lab.name}
                    control={form.control}
                    name={lab.name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t[lab.labelKey]}</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input {...field} type="number" step={lab.step} inputMode="decimal" className="h-10 rounded-xl pr-16" placeholder={lab.placeholder} />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">mg/dL</span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <FormSectionLabel>{isClinic ? t.medicalRecordVisitSectionAssessment : t.medicalRecordVisitNotesLabel}</FormSectionLabel>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                {isClinic && (
                  <>
                    <FormField
                      control={form.control}
                      name="findings"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-4">
                          <FormLabel>{t.examFindings}</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder={t.examFindingsPlaceholder} rows={2} className="resize-none rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="diagnosis"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-4">
                          <FormLabel>{t.medicalRecordVisitDiagnosis}</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder={t.medicalRecordVisitDiagnosisPlaceholder} rows={2} className="resize-none rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="advice"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-4">
                          <FormLabel>{t.examAdvice}</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder={t.examAdvicePlaceholder} rows={2} className="resize-none rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-4">
                      <FormLabel>{t.medicalRecordVisitNotesLabel}</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder={t.medicalRecordVisitNotesPlaceholder} rows={2} className="resize-none rounded-xl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={isPending} className="rounded-xl">
                {t.cancel}
              </Button>
              <Button type="submit" disabled={isPending} className="rounded-xl">
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t.medicalRecordVisitSaving}
                  </>
                ) : (
                  t.medicalRecordVisitSave
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
