import { axiosInstance } from "@/configs/axiosInstance";
import type { ApiResponse } from "@/types/api";
import type {
  CreateReceivablePayload,
  ReceivableDetail,
  ReceivableList,
  ReceivableListParams,
  ReceivablePaymentPayload,
  UpdateReceivablePayload,
} from "@/types/receivable";

const BASE = "/receivables";

export async function getReceivables(params?: ReceivableListParams): Promise<ApiResponse<ReceivableList>> {
  return (await axiosInstance.get<ApiResponse<ReceivableList>>(BASE, { params })).data;
}

export async function getReceivable(uuid: string): Promise<ApiResponse<ReceivableDetail>> {
  return (await axiosInstance.get<ApiResponse<ReceivableDetail>>(`${BASE}/${uuid}`)).data;
}

export async function createReceivable(payload: CreateReceivablePayload): Promise<ApiResponse<ReceivableDetail>> {
  return (await axiosInstance.post<ApiResponse<ReceivableDetail>>(BASE, payload)).data;
}

export async function updateReceivable(uuid: string, payload: UpdateReceivablePayload): Promise<ApiResponse<ReceivableDetail>> {
  return (await axiosInstance.put<ApiResponse<ReceivableDetail>>(`${BASE}/${uuid}`, payload)).data;
}

export async function deleteReceivable(uuid: string): Promise<ApiResponse<null>> {
  return (await axiosInstance.delete<ApiResponse<null>>(`${BASE}/${uuid}`)).data;
}

export async function addReceivablePayment(uuid: string, payload: ReceivablePaymentPayload): Promise<ApiResponse<ReceivableDetail>> {
  return (await axiosInstance.post<ApiResponse<ReceivableDetail>>(`${BASE}/${uuid}/payments`, payload)).data;
}

export async function deleteReceivablePayment(uuid: string, paymentUuid: string): Promise<ApiResponse<ReceivableDetail>> {
  return (await axiosInstance.delete<ApiResponse<ReceivableDetail>>(`${BASE}/${uuid}/payments/${paymentUuid}`)).data;
}
