export type ParameterDataType = "STRING" | "NUMBER" | "BOOLEAN" | "PERCENTAGE";

export interface Parameter {
  uuid: string;
  key: string;
  value: string;
  dataType: ParameterDataType;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ParameterListParams {
  search?: string;
  pharmacyUuid?: string;
  sortBy?: "key" | "value" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface UpdateParameterPayload {
  value: string;
  description?: string;
}
