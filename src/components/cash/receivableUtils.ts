import type { DebtRow } from "@/types/debt";
import { toDateInputValue } from "@/utils/dateHelpers";

/** Due before today and still owed. */
export const isOverdue = (r: Pick<DebtRow, "dueDate" | "paymentStatus">): boolean =>
  !!r.dueDate && r.paymentStatus !== "PAID" && toDateInputValue(new Date(r.dueDate)) < toDateInputValue(new Date());
