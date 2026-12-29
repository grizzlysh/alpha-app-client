import type { MoneySettings } from "@/utils/money";
import type { MedicineNameFormat } from "@/utils/medicineName";
import type { NameCase } from "@/utils/nameFormat";
import type { PatientCareMode } from "@/utils/patientCare";
import type { PharmacyRole } from "@/types/role";

export type PlatformRole = "PLATFORM_ADMIN" | "PLATFORM_VIEWER" | "PLATFORM_SUPPORT";

// Role shape inside accessiblePharmacies — no uuid, only returned in currentPharmacy
export interface PharmacyItemRole {
  name: string;
  type: PharmacyRole;
}

export interface PharmacyItem {
  uuid: string;
  name: string;
  address: string;
  role: PharmacyItemRole | null;
  hasHeadPharmacist?: boolean;
}

export interface LoginUserData {
  uuid: string;
  name: string;
  email: string;
  platformRole: PlatformRole | null;
  /** Signed in with a temporary password — must set a new one before working. */
  mustChangePassword?: boolean;
  accessiblePharmacies: PharmacyItem[];
}

// Full role object inside currentPharmacy — includes uuid
export interface PharmacyRoleItem {
  uuid: string;
  name: string;
  type: PharmacyRole;
}

export interface PermissionSet {
  read?: boolean;
  create?: boolean;
  update?: boolean;
  delete?: boolean;
  // Module-specific actions, e.g. stock.adjust, invoices.verify, sales.override_price.
  [action: string]: boolean | undefined;
}

export interface CurrentPharmacyData {
  uuid: string;
  name: string;
  role: PharmacyRoleItem | null;
  permissions: Record<string, PermissionSet>;
  /** How names are shown and printed at this pharmacy. */
  nameCase?: NameCase;
  /** How structured medicine names are put together. */
  medicineNameFormat?: MedicineNameFormat;
  /** Patient services this pharmacy offers (always CLINIC unless category APOTEK). */
  patientCareMode?: PatientCareMode;
  /** Days ahead a batch counts as expiring soon (EXPIRY_ALERT_DAYS). */
  expiryAlertDays?: number;
  /** How money is shown, and how far a payment may miss the bill. */
  money?: MoneySettings;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: LoginUserData;
  currentPharmacy: CurrentPharmacyData | null;
}

export interface SelectPharmacyPayload {
  pharmacyUuid: string;
}

export interface SelectPharmacyResponse {
  accessToken: string;
  user: LoginUserData;
  currentPharmacy: CurrentPharmacyData;
}

export interface MeResponse {
  user: LoginUserData;
  currentPharmacy: CurrentPharmacyData | null;
}

export interface AuthState {
  accessToken: string | null;
  user: LoginUserData | null;
  currentPharmacy: CurrentPharmacyData | null;
  permissions: Record<string, PermissionSet>;
  isAuthenticated: boolean;
  pharmacySelected: boolean;
}
