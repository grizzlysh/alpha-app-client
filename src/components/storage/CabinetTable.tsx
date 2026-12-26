import type { JSX } from "react";
import { useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type OnChangeFn,
  type SortingState,
} from "@tanstack/react-table";
import { Warehouse } from "lucide-react";

import type { Translations } from "@/configs/i18n";
import type { StorageCabinet } from "@/types/storage";
import { TableSortIcon } from "@/components/shared/TableSortIcon";
import { TableLoadingSkeleton } from "@/components/shared/TableLoadingSkeleton";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { TablePaginationFooter } from "@/components/shared/TablePaginationFooter";
import { CabinetRow } from "./CabinetRow";

export interface CabinetTableProps {
  /** Server-side sorting (useTableSorting). */
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  cabinets: StorageCabinet[];
  isLoading: boolean;
  search: string;
  t: Translations;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onAdd?: () => void;
  onEdit?: (c: StorageCabinet) => void;
  onDelete?: (c: StorageCabinet) => void;
  onViewShelves: (c: StorageCabinet) => void;
}

export function CabinetTable({
  sorting,
  onSortingChange,
  cabinets,
  isLoading,
  search,
  t,
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  onAdd,
  onEdit,
  onDelete,
  onViewShelves,
}: CabinetTableProps): JSX.Element {

  const columns = useMemo<ColumnDef<StorageCabinet>[]>(
    () => [
      { accessorKey: "name", header: t.cabinetName, enableSorting: true },
      { accessorKey: "description", header: t.cabinetDescription, enableSorting: false },
      { accessorKey: "status", header: t.cabinetStatus, enableSorting: true },
      { id: "shelves", header: "", enableSorting: false },
      { id: "actions", enableSorting: false },
    ],
    [t]
  );

  const table = useReactTable({
    data: cabinets,
    columns,
    state: { sorting },
    onSortingChange,
    manualSorting: true,
    enableMultiSort: false,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  if (isLoading) return <TableLoadingSkeleton />;
  if (cabinets.length === 0)
    return (
      <TableEmptyState
        isSearch={!!search}
        icon={<Warehouse className="h-8 w-8 text-muted-foreground/40" />}
        title={search ? t.cabinetNoResults : t.cabinetEmptyTitle}
        description={t.cabinetEmptyDesc}
        addLabel={t.cabinetAdd}
        onAdd={onAdd}
      />
    );

  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;

  const colVisibility: Record<string, string> = {
    name: "",
    description: "hidden md:table-cell",
    status: "",
    shelves: "hidden sm:table-cell",
  };

  const colMinWidth: Record<string, string> = {
    name: "min-w-[160px] sm:min-w-[220px]",
    description: "min-w-[200px]",
    status: "min-w-[110px]",
    shelves: "min-w-[140px]",
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {headerGroups.map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header, idx) => {
                  const isFirst = idx === 0;
                  const isLast = header.column.id === "actions";
                  const isSorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();

                  if (isLast) {
                    return (
                      <th
                        key={header.id}
                        className="sticky right-0 z-10 w-14 border-l border-border/40 bg-muted px-3 py-3"
                      />
                    );
                  }

                  return (
                    <th
                      key={header.id}
                      className={[
                        isFirst
                          ? "sticky left-0 z-10 border-r border-border/40"
                          : (colVisibility[header.column.id] ?? ""),
                        colMinWidth[header.column.id] ?? "",
                        "bg-muted px-5 py-3 text-left",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => {
                            const current = header.column.getIsSorted();
                            if (current === false) header.column.toggleSorting(false);
                            else if (current === "asc") header.column.toggleSorting(true);
                            else header.column.clearSorting();
                          }}
                          className="group flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <TableSortIcon isSorted={isSorted} />
                        </button>
                      ) : (
                        <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <CabinetRow
                key={row.original.uuid}
                cabinet={row.original}
                t={t}
                onEdit={onEdit ? () => onEdit(row.original) : undefined}
                onDelete={onDelete ? () => onDelete(row.original) : undefined}
                onViewShelves={() => onViewShelves(row.original)}
              />
            ))}
          </tbody>
        </table>
      </div>

      <TablePaginationFooter
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        labels={t}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </>
  );
}
