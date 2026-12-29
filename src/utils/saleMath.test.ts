import { expect, it } from "vitest";

import { computeTotals } from "./saleMath";

// The same figures as the server's test: both sides must round alike.
it("charges whole rupiah, and what is shown adds up", () => {
  const sale = (unitPrice: number, quantityPieces: number) => computeTotals([{ unitPrice, quantityPieces, discount: 0 }], 0, 11);
  expect(sale(15_250.5, 1)).toMatchObject({ dpp: 15_250.5, ppnAmount: 1678, grandTotal: 16_929 });
  expect(sale(1_333, 3)).toMatchObject({ ppnAmount: 440, grandTotal: 4_439 });
  for (let price = 100; price < 3000; price += 0.37) {
    const s = sale(Number(price.toFixed(2)), 3);
    expect(Math.round(s.dpp) + s.ppnAmount).toBe(s.grandTotal);
  }
});
