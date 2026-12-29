/** Why a bill counts as paid although the money differs from it. */
export type SettleReason = "ROUNDING" | "DISCOUNT";

/** On a payment that settled its bill for a different amount. */
export interface PaymentAdjustment {
  /** Left unpaid on purpose (+) or paid too much (−); 0 when it matched. */
  adjustment: number;
  adjustmentReason: SettleReason | null;
}
