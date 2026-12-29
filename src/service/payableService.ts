import { axiosInstance } from "@/configs/axiosInstance";
import type { ApiResponse } from "@/types/api";
import type {
  CreatePayablePayload,
  PayableDetail,
  PayableList,
  PayableListParams,
  PayablePaymentPayload,
  UpdatePayablePayload,
} from "@/types/payable";

const BASE = "/payables";

export async function getPayables(params?: PayableListParams): Promise<ApiResponse<PayableList>> {
  return (await axiosInstance.get<ApiResponse<PayableList>>(BASE, { params })).data;
}

export async function getPayable(uuid: string): Promise<ApiResponse<PayableDetail>> {
  return (await axiosInstance.get<ApiResponse<PayableDetail>>(`${BASE}/${uuid}`)).data;
}

export async function createPayable(payload: CreatePayablePayload): Promise<ApiResponse<PayableDetail>> {
  return (await axiosInstance.post<ApiResponse<PayableDetail>>(BASE, payload)).data;
}

export async function updatePayable(uuid: string, payload: UpdatePayablePayload): Promise<ApiResponse<PayableDetail>> {
  return (await axiosInstance.put<ApiResponse<PayableDetail>>(`${BASE}/${uuid}`, payload)).data;
}

export async function deletePayable(uuid: string): Promise<ApiResponse<null>> {
  return (await axiosInstance.delete<ApiResponse<null>>(`${BASE}/${uuid}`)).data;
}

export async function addPayablePayment(uuid: string, payload: PayablePaymentPayload): Promise<ApiResponse<PayableDetail>> {
  return (await axiosInstance.post<ApiResponse<PayableDetail>>(`${BASE}/${uuid}/payments`, payload)).data;
}

export async function deletePayablePayment(uuid: string, paymentUuid: string): Promise<ApiResponse<PayableDetail>> {
  return (await axiosInstance.delete<ApiResponse<PayableDetail>>(`${BASE}/${uuid}/payments/${paymentUuid}`)).data;
}
