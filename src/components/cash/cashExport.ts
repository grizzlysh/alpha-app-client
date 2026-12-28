import type { Translations } from "@/configs/i18n";
import { getCashEntries } from "@/service/cashService";
import type { CashEntry, CashEntryListParams } from "@/types/cash";
import { toDateInputValue } from "@/utils/dateHelpers";
import { addSheet, downloadWorkbook, newWorkbook } from "@/utils/excel";
import { entryDate, entryPlace, entryTitle, sourceLabel, statusLabel } from "./cashLabels";

const PAGE = 1000;

/** Every entry behind the current filters, not just the page on screen. */
export async function downloadCashEntries(name: string, params: CashEntryListParams, t: Translations): Promise<void> {
  const entries: CashEntry[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    const res = await getCashEntries({ ...params, page, limit: PAGE });
    entries.push(...(res.data ?? []));
    totalPages = res.meta?.totalPages ?? 1;
  }
  const wb = await newWorkbook();
  addSheet(wb, name, [
    [t.cashDate, t.cashDescription, t.cashKind, t.cashNote, t.cashPlace, t.cashIn, t.cashOut, t.cashStatus, t.cashBy, t.cashReason],
    ...entries.map((e) => [
      entryDate(e.occurredAt),
      entryTitle(e, t),
      sourceLabel(e.source, t),
      [e.reference, e.note].filter(Boolean).join(" · "),
      entryPlace(e, t),
      e.type === "IN" ? e.amount : null,
      e.type === "OUT" ? e.amount : null,
      e.counted ? statusLabel(e.status, t) : `${statusLabel(e.status, t)} · ${t.cashNotCounted}`,
      e.createdBy,
      e.voidReason ?? e.reviewNote,
    ]),
  ]);
  await downloadWorkbook(wb, `${name.toLowerCase()}-${toDateInputValue(new Date())}.xlsx`);
}
