import type { JSX } from "react";
import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn } from "@/utils/cn";

import type { ReportSort } from "@/types/report";

export interface ReportTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T, index: number) => JSX.Element | string | number | null;
}

interface ReportTableProps<T> {
  columns: ReportTableColumn<T>[];
  rows: T[];
  keyExtractor: (row: T, index: number) => string;
  emptyLabel?: string;
  /**
   * Paged lists: the server sorts, so a header click orders every row and not
   * just this page. Pass the current sort, a change handler and the column keys
   * the endpoint can sort by (others are not clickable).
   */
  serverSort?: {
    sort: ReportSort | null;
    onChange: (sort: ReportSort | null) => void;
    keys: readonly string[];
  };
}

/** Text in natural order ("Etalase 2" before "Etalase 10"), case side by side. */
const compareText = (a: string, b: string): number => a.localeCompare(b, "id", { numeric: true, sensitivity: "base" });

export function ReportTable<T>({
  columns,
  rows,
  keyExtractor,
  emptyLabel = "No data",
  serverSort,
}: ReportTableProps<T>): JSX.Element {
  const [localSort, setLocalSort] = useState<ReportSort | null>(null);
  const sort = serverSort ? serverSort.sort : localSort;
  const canSort = (col: ReportTableColumn<T>): boolean =>
    serverSort ? serverSort.keys.includes(col.key) : !!col.sortValue;

  function handleHeaderClick(col: ReportTableColumn<T>): void {
    if (!canSort(col)) return;
    const next: ReportSort | null =
      !sort || sort.key !== col.key ? { key: col.key, dir: "asc" } : sort.dir === "asc" ? { key: col.key, dir: "desc" } : null;
    if (serverSort) serverSort.onChange(next);
    else setLocalSort(next);
  }

  const sortedRows = useMemo(() => {
    // The server already sent the rows in order.
    if (serverSort || !localSort) return rows;
    const col = columns.find((c) => c.key === localSort.key);
    if (!col?.sortValue) return rows;
    const value = col.sortValue;
    const sign = localSort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      const diff = typeof av === "number" && typeof bv === "number" ? av - bv : compareText(String(av), String(bv));
      return sign * diff;
    });
  }, [rows, localSort, serverSort, columns]);

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {columns.map((col) => {
              const isSortable = canSort(col);
              const isActive = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  onClick={() => handleHeaderClick(col)}
                  className={cn(
                    "px-4 py-2.5 text-left font-medium text-muted-foreground whitespace-nowrap",
                    col.className,
                    isSortable && "cursor-pointer select-none hover:text-foreground transition-colors"
                  )}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {isSortable && (
                      <span className="shrink-0 text-muted-foreground/60">
                        {isActive && sort?.dir === "asc" ? (
                          <ChevronUp className="h-3.5 w-3.5 text-foreground" />
                        ) : isActive && sort?.dir === "desc" ? (
                          <ChevronDown className="h-3.5 w-3.5 text-foreground" />
                        ) : (
                          <ChevronsUpDown className="h-3.5 w-3.5" />
                        )}
                      </span>
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-muted-foreground"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            sortedRows.map((row, i) => (
              <tr
                key={keyExtractor(row, i)}
                className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("whitespace-nowrap px-4 py-2.5 text-foreground", col.className)}
                  >
                    {col.render(row, i)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
