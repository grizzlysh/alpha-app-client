import { useSelector } from "react-redux";
import type { RootState } from "@/store";

const DEFAULT_EXPIRY_ALERT_DAYS = 30;

/** Days ahead a batch counts as "expiring soon" (business parameter EXPIRY_ALERT_DAYS). */
export function useExpiryAlertDays(): number {
  return useSelector((state: RootState) => {
    const v = state.auth.currentPharmacy?.expiryAlertDays;
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : DEFAULT_EXPIRY_ALERT_DAYS;
  });
}
