import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { OnChangeFn, SortingState } from "@tanstack/react-table";
import { useState } from "react";
import { useSelector } from "react-redux";

import { CASH_KEY } from "@/hooks/useCashMutation";
import { useTablePageState } from "@/hooks/useTablePageState";
import { useTableSorting } from "@/hooks/useTableSorting";
import { getCashEntries } from "@/service/cashService";
import type { RootState } from "@/store";
import type { CashEntry, CashEntryListParams } from "@/types/cash";

type Filters = Pick<CashEntryListParams, "type" | "source" | "status" | "accountUuid" | "categoryUuid" | "dateFrom" | "dateTo">;

interface UseCashEntryListReturn {
  filters: Filters;
  /** Changes some filters and goes back to page 1; an empty value clears one. */
  setFilters: (patch: Filters) => void;
  search: string;
  onSearchChange: (value: string) => void;
  isFiltered: boolean;
  isFetching: boolean;
  /** Filters, search and sort as sent to the server (without the page). */
  params: CashEntryListParams;
  table: {
    entries: CashEntry[];
    isLoading: boolean;
    sorting: SortingState;
    onSortingChange: OnChangeFn<SortingState>;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
  };
}

/** A filtered, paged list of cash entries. `fixed` filters always apply. */
export function useCashEntryList(fixed: Filters = {}, initial: Filters = {}): UseCashEntryListReturn {
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const { searchInput, debouncedSearch, page, setPage, limit, handleLimitChange, handleSearchChange } = useTablePageState();
  const sort = useTableSorting(["occurredAt", "amount"] as const, () => setPage(1));
  const [filters, setFiltersState] = useState<Filters>(initial);

  const params: CashEntryListParams = {
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    ...fixed,
    ...sort.sortParams,
    search: debouncedSearch || undefined,
  };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [CASH_KEY, "entries", pharmacyUuid, params, page, limit],
    queryFn: () => getCashEntries({ ...params, page, limit }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  return {
    filters,
    setFilters: (patch) => {
      setFiltersState((prev) => ({ ...prev, ...patch }));
      setPage(1);
    },
    search: searchInput,
    onSearchChange: handleSearchChange,
    isFiltered: !!debouncedSearch || Object.values(filters).some(Boolean),
    isFetching: isFetching && !isLoading,
    params,
    table: {
      entries: data?.data ?? [],
      isLoading,
      sorting: sort.sorting,
      onSortingChange: sort.onSortingChange,
      page,
      limit,
      total: data?.meta?.total ?? 0,
      totalPages: data?.meta?.totalPages ?? 1,
      onPageChange: setPage,
      onLimitChange: handleLimitChange,
    },
  };
}
