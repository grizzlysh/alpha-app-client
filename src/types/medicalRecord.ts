export type AllergyType = "MEDICINE" | "FOOD" | "ENVIRONMENT" | "OTHER";
export type AllergySeverity = "MILD" | "MODERATE" | "SEVERE";

export interface Allergy {
  uuid: string;
  allergenName: string;
  allergenType: AllergyType;
  reaction: string | null;
  severity: AllergySeverity;
  notes: string | null;
  createdAt: string;
}

export interface MedicalRecord {
  uuid: string;
  number: string;
  bloodType: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  customer: {
    uuid: string;
    name: string;
    phone: string | null;
  };
  allergies: Allergy[];
  createdAt: string;
  updatedAt: string;
}

export interface MedicalVisitDoctor {
  uuid: string;
  name: string;
}

export interface MedicalVisitPrescription {
  uuid: string;
  prescriptionNumber: string | null;
  status: "PENDING" | "DISPENSED" | "PARTIAL" | "CANCELLED" | "EXPIRED";
}

export interface MedicalVisit {
  uuid: string;
  status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  queueNumber: number | null;
  visitDate: string;
  chiefComplaint: string | null;
  findings: string | null;
  diagnosis: string | null;
  advice: string | null;
  notes: string | null;
  weightKg: number | null;
  heightCm: number | null;
  bloodPressure: string | null;
  temperatureCelsius: number | null;
  pulsePerMinute: number | null;
  oxygenSaturation: number | null;
  /** Optional health-check results, mg/dL (uric acid may arrive as a decimal string). */
  bloodGlucose: number | null;
  cholesterol: number | null;
  uricAcid: number | string | null;
  triagedAt: string | null;
  prescription: MedicalVisitPrescription | null;
  doctor: MedicalVisitDoctor | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateMedicalRecordPayload {
  bloodType?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface CreateAllergyPayload {
  allergenName: string;
  allergenType: AllergyType;
  reaction?: string;
  severity: AllergySeverity;
  notes?: string;
}

export type UpdateAllergyPayload = Partial<CreateAllergyPayload>;

export interface CreateVisitPayload {
  visitDate: string;
  chiefComplaint?: string;
  findings?: string;
  diagnosis?: string;
  advice?: string;
  notes?: string;
  weightKg?: number;
  heightCm?: number;
  bloodPressure?: string;
  temperatureCelsius?: number;
  pulsePerMinute?: number;
  oxygenSaturation?: number;
  bloodGlucose?: number | null;
  cholesterol?: number | null;
  uricAcid?: number | null;
  prescriptionUuid?: string;
  doctorUuid?: string;
}

export type UpdateVisitPayload = Partial<CreateVisitPayload>;

export interface VisitListParams {
  page?: number;
  limit?: number;
}
