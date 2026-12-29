import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

import { CASH_KEY } from "@/hooks/useCashMutation";
import { getCashAccounts, getCashCategories, getCashPosition, getCashSources } from "@/service/cashService";
import type { RootState } from "@/store";
import type { CashAccount, CashCategory, CashEntryType, CashPosition, CashSources } from "@/types/cash";

interface CashQuery<T> {
  data: T | undefined;
  isLoading: boolean;
}

const usePharmacyUuid = (): string | undefined => useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);

export function useCashAccounts(enabled = true): CashQuery<CashAccount[]> {
  const pharmacyUuid = usePharmacyUuid();
  return useQuery({
    queryKey: [CASH_KEY, "accounts", pharmacyUuid],
    queryFn: getCashAccounts,
    enabled,
    staleTime: 0, // sales and invoice payments change it from other pages
    select: (res) => res.data ?? [],
  });
}

export function useCashCategories(type?: CashEntryType): CashQuery<CashCategory[]> {
  const pharmacyUuid = usePharmacyUuid();
  return useQuery({
    queryKey: [CASH_KEY, "categories", pharmacyUuid, type],
    queryFn: () => getCashCategories(type),
    staleTime: 0, // sales and invoice payments change it from other pages
    select: (res) => res.data ?? [],
  });
}

/** Places to pay from: names only, also for staff who may not see balances. */
export function useCashSources(enabled = true): CashQuery<CashSources> {
  const pharmacyUuid = usePharmacyUuid();
  return useQuery({
    queryKey: [CASH_KEY, "sources", pharmacyUuid],
    queryFn: getCashSources,
    enabled,
    staleTime: 0, // sales and invoice payments change it from other pages
    select: (res) => res.data ?? undefined,
  });
}

export function useCashPosition(): CashQuery<CashPosition> {
  const pharmacyUuid = usePharmacyUuid();
  return useQuery({
    queryKey: [CASH_KEY, "position", pharmacyUuid],
    queryFn: getCashPosition,
    staleTime: 0, // sales and invoice payments change it from other pages
    select: (res) => res.data ?? undefined,
  });
}
