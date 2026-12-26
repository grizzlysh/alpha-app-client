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
import { ClipboardList } from "lucide-react";

import type { Translations } from "@/configs/i18n";
import type { PurchaseOrder } from "@/types/purchaseOrder";
import { TableSortIcon } from "@/components/shared/TableSortIcon";
import { TableLoadingSkeleton } from "@/components/shared/TableLoadingSkeleton";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { TablePaginationFooter } from "@/components/shared/TablePaginationFooter";
import { PurchaseOrderRow } from "./PurchaseOrderRow";

// ── PurchaseOrderTable ────────────────────────────────────────────────────────

export interface PurchaseOrderTableProps {
  /** Server-side sorting (useTableSorting). */
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  orders: PurchaseOrder[];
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
  onDetails: (o: PurchaseOrder) => void;
  onEdit?: (o: PurchaseOrder) => void;
  onPrint: (o: PurchaseOrder) => void;
  onMarkReceived?: (o: PurchaseOrder) => void;
  onRepurchase?: (o: PurchaseOrder) => void;
  onCancel?: (o: PurchaseOrder) => void;
  onDelete?: (o: PurchaseOrder) => void;
}

export function PurchaseOrderTable({
  sorting,
  onSortingChange,
  orders,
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
  onDetails,
  onEdit,
  onPrint,
  onMarkReceived: _onMarkReceived,
  onRepurchase,
  onCancel,
  onDelete,
}: PurchaseOrderTableProps): JSX.Element {

  const columns = useMemo<ColumnDef<PurchaseOrder>[]>(
    () => [
      { accessorKey: "orderNumber", header: t.poOrderNumber, enableSorting: true },
      { accessorKey: "status", header: t.poStatus, enableSorting: false },
      { id: "itemCount", header: t.poItemsSection, enableSorting: false },
      { accessorKey: "orderedAt", header: t.poOrderedAt, enableSorting: true },
      { id: "signedBy", header: t.poSignedBy, enableSorting: false },
      { id: "actions", enableSorting: false },
    ],
    [t]
  );

  const table = useReactTable({
    data: orders,
    columns,
    state: { sorting },
    onSortingChange,
    manualSorting: true,
    enableMultiSort: false,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  if (isLoading) return <TableLoadingSkeleton />;
  if (orders.length === 0)
    return (
      <TableEmptyState
        isSearch={!!search}
        icon={<ClipboardList className="h-8 w-8 text-muted-foreground/40" />}
        title={search ? t.poNoResults : t.poEmptyTitle}
        description={t.poEmptyDesc}
        addLabel={t.poAdd}
        onAdd={onAdd}
      />
    );

  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;

  const colVisibility: Record<string, string> = {
    orderNumber: "",
    status: "",
    itemCount: "hidden sm:table-cell",
    orderedAt: "hidden md:table-cell",
    signedBy: "hidden lg:table-cell",
  };

  const colMinWidth: Record<string, string> = {
    orderNumber: "min-w-[160px] sm:min-w-[220px]",
    status: "min-w-[120px]",
    itemCount: "min-w-[90px]",
    orderedAt: "min-w-[130px]",
    signedBy: "min-w-[140px]",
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
              <PurchaseOrderRow
                key={row.original.uuid}
                order={row.original}
                t={t}
                onDetails={() => onDetails(row.original)}
                onEdit={onEdit ? () => onEdit(row.original) : undefined}
                onPrint={() => onPrint(row.original)}
                onRepurchase={onRepurchase ? () => onRepurchase(row.original) : undefined}
                onCancel={onCancel ? () => onCancel(row.original) : undefined}
                onDelete={onDelete ? () => onDelete(row.original) : undefined}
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
