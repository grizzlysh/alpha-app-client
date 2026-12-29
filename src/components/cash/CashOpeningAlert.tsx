import type { JSX } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import type { CashAccount } from "@/types/cash";
import { CashOpeningModal } from "./CashOpeningModal";

/** Asks for the opening balance of every place that has none yet. */
export function CashOpeningAlert({ accounts }: { accounts: CashAccount[] }): JSX.Element | null {
  const { t } = useLanguage();
  const [opening, setOpening] = useState<CashAccount | null>(null);
  const missing = accounts.filter((a) => a.isActive && !a.openingAt);
  if (missing.length === 0) return null;

  return (
    <div role="alert" className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <p className="font-semibold text-foreground">{t.cashOpeningTitle}</p>
      <p className="text-muted-foreground">{t.cashOpeningDesc.replace("{names}", missing.map((a) => a.name).join(", "))}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {missing.map((a) => (
          <Button key={a.uuid} type="button" size="sm" variant="outline" className="rounded-lg" onClick={() => setOpening(a)}>
            {t.cashOpeningSet} {a.name}
          </Button>
        ))}
      </div>
      {opening && <CashOpeningModal account={opening} onClose={() => setOpening(null)} />}
    </div>
  );
}
