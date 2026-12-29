import { axiosInstance } from "@/configs/axiosInstance";
import type { ApiResponse } from "@/types/api";
import type {
  CashAccount,
  CashCategory,
  CashEntry,
  CashEntryListParams,
  CashEntryType,
  CashPosition,
  CashSources,
  CashSummary,
  CashSummaryParams,
  CreateCashAccountPayload,
  CreateCashCategoryPayload,
  CreateCashEntryPayload,
  CreateCashTransferPayload,
  UpdateCashAccountPayload,
  UpdateCashCategoryPayload,
} from "@/types/cash";

const get = async <T>(path: string, params?: object): Promise<ApiResponse<T>> =>
  (await axiosInstance.get<ApiResponse<T>>(`/cash${path}`, { params })).data;

export const getCashSources = (): Promise<ApiResponse<CashSources>> => get("/sources");
export const getCashAccounts = (): Promise<ApiResponse<CashAccount[]>> => get("/accounts");
export const getCashCategories = (type?: CashEntryType): Promise<ApiResponse<CashCategory[]>> => get("/categories", { type });
export const getCashEntries = (params?: CashEntryListParams): Promise<ApiResponse<CashEntry[]>> => get("/entries", params);
export const getCashSummary = (params?: CashSummaryParams): Promise<ApiResponse<CashSummary>> => get("/summary", params);
export const getCashPosition = (): Promise<ApiResponse<CashPosition>> => get("/position");

export async function createCashEntry(payload: CreateCashEntryPayload): Promise<ApiResponse<CashEntry>> {
  return (await axiosInstance.post<ApiResponse<CashEntry>>("/cash/entries", payload)).data;
}

export async function createCashTransfer(payload: CreateCashTransferPayload): Promise<ApiResponse<null>> {
  return (await axiosInstance.post<ApiResponse<null>>("/cash/transfers", payload)).data;
}

export type CashEntryAction = "approve" | "reject" | "repaid" | "void";

export async function changeCashEntry(uuid: string, action: CashEntryAction, reason?: string): Promise<ApiResponse<CashEntry>> {
  return (await axiosInstance.patch<ApiResponse<CashEntry>>(`/cash/entries/${uuid}/${action}`, reason ? { reason } : {})).data;
}

export async function createCashAccount(payload: CreateCashAccountPayload): Promise<ApiResponse<null>> {
  return (await axiosInstance.post<ApiResponse<null>>("/cash/accounts", payload)).data;
}

export async function updateCashAccount(uuid: string, payload: UpdateCashAccountPayload): Promise<ApiResponse<null>> {
  return (await axiosInstance.put<ApiResponse<null>>(`/cash/accounts/${uuid}`, payload)).data;
}

export async function setCashOpeningBalance(uuid: string, openingBalance: number): Promise<ApiResponse<null>> {
  return (await axiosInstance.put<ApiResponse<null>>(`/cash/accounts/${uuid}/opening-balance`, { openingBalance })).data;
}

export async function deleteCashAccount(uuid: string): Promise<ApiResponse<null>> {
  return (await axiosInstance.delete<ApiResponse<null>>(`/cash/accounts/${uuid}`)).data;
}

export async function createCashCategory(payload: CreateCashCategoryPayload): Promise<ApiResponse<CashCategory>> {
  return (await axiosInstance.post<ApiResponse<CashCategory>>("/cash/categories", payload)).data;
}

export async function updateCashCategory(uuid: string, payload: UpdateCashCategoryPayload): Promise<ApiResponse<CashCategory>> {
  return (await axiosInstance.put<ApiResponse<CashCategory>>(`/cash/categories/${uuid}`, payload)).data;
}

export async function deleteCashCategory(uuid: string): Promise<ApiResponse<null>> {
  return (await axiosInstance.delete<ApiResponse<null>>(`/cash/categories/${uuid}`)).data;
}
