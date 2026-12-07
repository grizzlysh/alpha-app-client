import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useDebounce } from "use-debounce";
import { MapPin, PackageX, Search, Loader2, X, AlertTriangle } from "lucide-react";

import { cn } from "@/utils/cn";
import { useLanguage } from "@/hooks/useLanguage";
import { locateMedicines } from "@/service/inventoryService";
import type { InventoryLocateResult, InventoryMedicineLocation } from "@/types/inventory";

const NO_RESULTS: InventoryLocateResult[] = [];

interface Props {
  /** Results of the current search ([] while typing too little), null when cleared. */
  onResults: (results: InventoryLocateResult[] | null) => void;
  onPick: (location: InventoryMedicineLocation) => void;
}

/**
 * "Where is amlodipin?" — type a name, ingredient or barcode; every bin that
 * holds it is listed, and the page highlights them on the plan.
 */
export function InventoryLocate({ onResults, onPick }: Props): JSX.Element {
  const { t } = useLanguage();
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [search] = useDebounce(input.trim(), 300);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = search.length >= 2;

  const { data, isFetching } = useQuery({
    queryKey: ["inventory-locate", search],
    queryFn: () => locateMedicines(search),
    enabled: active,
    placeholderData: keepPreviousData,
  });
  const results = active ? data?.data ?? null : null;

  const hasInput = input.trim() !== "";
  useEffect(() => { onResults(hasInput ? results ?? NO_RESULTS : null); }, [results, hasInput, onResults]);

  // Close the list on a click outside; the highlight stays until cleared.
  useEffect(() => {
    function onDown(e: MouseEvent): void {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function clear(): void {
    setInput("");
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className="relative w-full sm:w-80">
      <div
        className={cn(
          "flex h-9 items-center gap-2 rounded-xl border border-border bg-background px-3 transition-all",
          "focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
          input && "border-amber-500/60"
        )}
      >
        <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={input}
          onChange={(e) => { setInput(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Escape") clear(); }}
          placeholder={t.inventoryLocatePlaceholder}
          aria-label={t.inventoryLocatePlaceholder}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
        />
        {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
        {input && !isFetching && (
          <button type="button" onClick={clear} aria-label={t.cancel} className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && active && results && (
        <div className="absolute right-0 top-full z-30 mt-1 max-h-[60vh] w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg sm:w-[26rem]">
          {results.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
              <PackageX className="h-4 w-4" />
              {t.inventoryLocateNoResult}
            </div>
          ) : (
            results.map((r) => (
              <div key={r.medicine.uuid} className="rounded-lg px-2 py-2">
                <div className="flex items-baseline justify-between gap-2 px-1">
                  <p className="name-case truncate text-sm font-semibold">{r.medicine.name}</p>
                  <span className="flex-shrink-0 text-xs font-medium tabular-nums">
                    {r.totalPieces} {r.medicine.unit}
                  </span>
                </div>
                <div className="mt-1 space-y-0.5">
                  {r.locations.map((loc) => (
                    <button
                      key={loc.bin.uuid}
                      type="button"
                      onClick={() => { onPick(loc); setOpen(false); }}
                      className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-muted"
                    >
                      <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-amber-500" />
                      <span className="min-w-0 flex-1 truncate">
                        {loc.cabinet.name} <span className="text-muted-foreground">›</span> {loc.shelf.name}{" "}
                        <span className="text-muted-foreground">›</span> <span className="font-medium">{loc.bin.name}</span>
                      </span>
                      {loc.expiryStatus !== "OK" && (
                        <AlertTriangle className={cn("h-3 w-3 flex-shrink-0", loc.expiryStatus === "EXPIRED" ? "text-red-500" : "text-amber-500")} />
                      )}
                      <span className="flex-shrink-0 tabular-nums text-muted-foreground">{loc.pieces}</span>
                    </button>
                  ))}
                  {r.unplacedPieces > 0 && (
                    <p className="flex items-center gap-2 px-1 py-1 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 flex-shrink-0 opacity-40" />
                      {t.inventoryLocateNotPlaced.replace("{n}", `${r.unplacedPieces} ${r.medicine.unit}`)}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
