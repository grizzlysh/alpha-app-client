import { useState } from "react";

import type { ReportSort, ReportSortParams } from "@/types/report";

interface UseReportSortReturn {
  sort: ReportSort | null;
  /** What to send with the list request; empty = the report's default order. */
  params: ReportSortParams;
  onChange: (sort: ReportSort | null) => void;
}

/** Server-side column sort for a paged report list; a change calls `onChange` (back to page 1). */
export function useReportSort(onChange: () => void): UseReportSortReturn {
  const [sort, setSort] = useState<ReportSort | null>(null);
  return {
    sort,
    params: sort ? { sortBy: sort.key, sortOrder: sort.dir } : {},
    onChange: (next) => {
      setSort(next);
      onChange();
    },
  };
}
