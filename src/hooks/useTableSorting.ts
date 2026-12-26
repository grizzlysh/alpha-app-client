import { useState } from "react";
import type { OnChangeFn, SortingState } from "@tanstack/react-table";

export type SortOrder = "asc" | "desc";

export interface TableSortParams<K extends string> {
  sortBy?: K;
  sortOrder?: SortOrder;
}

interface UseTableSortingReturn<K extends string> {
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  /** What to send to the list endpoint; empty = the server's default order. */
  sortParams: TableSortParams<K>;
}

/**
 * Column sorting done by the server, so a header click orders every row, not
 * just the page on screen. `sortable` lists the column ids the endpoint takes
 * as sortBy, or maps a column id to its sortBy when they differ. Changing the
 * sort calls `onChange`, which pages pass to go back to page 1.
 */
export function useTableSorting<K extends string>(
  sortable: readonly K[] | Readonly<Record<string, K>>,
  onChange?: () => void
): UseTableSortingReturn<K> {
  const [sorting, setSorting] = useState<SortingState>([]);

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((prev) => (typeof updater === "function" ? updater(prev) : updater));
    onChange?.();
  };

  const first = sorting[0];
  const sortBy = first ? (isList(sortable) ? sortable.find((k) => k === first.id) : sortable[first.id]) : undefined;
  const sortParams: TableSortParams<K> = sortBy ? { sortBy, sortOrder: first.desc ? "desc" : "asc" } : {};

  return { sorting, onSortingChange, sortParams };
}

function isList<K extends string>(sortable: readonly K[] | Readonly<Record<string, K>>): sortable is readonly K[] {
  return Array.isArray(sortable);
}
