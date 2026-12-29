import type React from "react";

import { formatCurrency, formatNumber } from "@/utils/money";

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  borderRadius: 12,
  border: "1px solid hsl(var(--border))",
  backgroundColor: "hsl(var(--card))",
  color: "hsl(var(--card-foreground))",
  fontSize: 12,
};

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `Rp ${formatNumber(value / 1_000_000, 1)}jt`;
  }
  if (value >= 1_000) {
    return `Rp ${formatNumber(value / 1_000, 0)}rb`;
  }
  return formatCurrency(value);
}
