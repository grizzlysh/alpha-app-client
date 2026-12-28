import type { JSX } from "react";
import { parse } from "date-fns";

import { DateInput } from "@/components/ui/date-input";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";

interface CashDateFilterProps {
  dateFrom?: string;
  dateTo?: string;
  onChange: (range: { dateFrom?: string; dateTo?: string }) => void;
  inputClassName?: string;
}

const toDate = (value: string | undefined): Date | undefined => (value ? parse(value, "yyyy-MM-dd", new Date()) : undefined);

export function CashDateFilter({ dateFrom, dateTo, onChange, inputClassName }: CashDateFilterProps): JSX.Element {
  const { t } = useLanguage();
  return (
    <div className="flex w-full items-center gap-2 md:w-auto md:shrink-0">
      <DateInput
        value={dateFrom}
        placeholder={t.cashFrom}
        maxDate={toDate(dateTo) ?? new Date()}
        onChange={(v) => onChange({ dateFrom: v, dateTo })}
        className={cn("min-w-0 flex-1 rounded-xl px-3 md:w-44 md:flex-none", inputClassName)}
      />
      <span className="text-muted-foreground" aria-hidden>
        –
      </span>
      <DateInput
        value={dateTo}
        placeholder={t.cashTo}
        minDate={toDate(dateFrom)}
        maxDate={new Date()}
        onChange={(v) => onChange({ dateFrom, dateTo: v })}
        className={cn("min-w-0 flex-1 rounded-xl px-3 md:w-44 md:flex-none", inputClassName)}
      />
    </div>
  );
}
