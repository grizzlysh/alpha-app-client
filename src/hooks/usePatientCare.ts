import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { isPatientCareMode, patientCareAtLeast, type PatientCareMode } from "@/utils/patientCare";

/** The selected pharmacy's patient services; CLINIC (everything) when unknown, as before the setting existed. */
export function usePatientCareMode(): PatientCareMode {
  return useSelector((state: RootState) => {
    const v = state.auth.currentPharmacy?.patientCareMode;
    return isPatientCareMode(v) ? v : "CLINIC";
  });
}

/** `atLeast("HEALTH_CHECK")` → whether the selected pharmacy offers at least that. */
export function usePatientCare(): { mode: PatientCareMode; atLeast: (minimum: PatientCareMode) => boolean } {
  const mode = usePatientCareMode();
  return { mode, atLeast: (minimum) => patientCareAtLeast(mode, minimum) };
}
