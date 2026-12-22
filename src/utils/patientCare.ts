/**
 * Patient services a pharmacy offers (business parameter PATIENT_CARE_MODE), least to most.
 * Only an APOTEK chooses; clinics, hospitals and puskesmas always get CLINIC.
 * - PHARMACY_ONLY: patient notes (allergies, blood type, emergency contact) and medication history
 * - HEALTH_CHECK:  + health checks (vital signs, blood glucose, cholesterol, uric acid) without a doctor
 * - CLINIC:        + doctor's practice (queue, triage, exam, diagnosis, prescribing from a visit)
 */
export type PatientCareMode = "PHARMACY_ONLY" | "HEALTH_CHECK" | "CLINIC";

export const PATIENT_CARE_MODES: PatientCareMode[] = ["PHARMACY_ONLY", "HEALTH_CHECK", "CLINIC"];

export const PATIENT_CARE_MODE_KEY = "PATIENT_CARE_MODE";

const LEVEL: Record<PatientCareMode, number> = { PHARMACY_ONLY: 0, HEALTH_CHECK: 1, CLINIC: 2 };

export const isPatientCareMode = (value: unknown): value is PatientCareMode =>
  PATIENT_CARE_MODES.includes(value as PatientCareMode);

/** True when `mode` offers at least the services of `minimum`. */
export const patientCareAtLeast = (mode: PatientCareMode, minimum: PatientCareMode): boolean =>
  LEVEL[mode] >= LEVEL[minimum];
