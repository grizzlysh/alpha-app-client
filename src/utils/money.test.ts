import { afterEach, describe, expect, it } from "vitest";
import { applyMoneySettings, formatCurrency, formatNumber, parseNumber, readTypedAmount, shownAmount } from "./money";

const use = (thousandSeparator: "DOT" | "COMMA", decimalDigits: number): void =>
  applyMoneySettings({ thousandSeparator, decimalDigits, roundingLimit: 10_000 });

/** Types characters one by one at the end of an empty field. */
const type = (keys: string) => {
  let field = { text: "", value: null as number | null, caret: 0 };
  for (const k of keys) field = readTypedAmount(field.text + k, field.text.length + 1, field.text);
  return field;
};

afterEach(() => applyMoneySettings(undefined));

describe("showing money", () => {
  it("uses the Indonesian format without decimals by default", () => {
    expect(formatCurrency(200313)).toBe("Rp 200.313");
    expect(formatCurrency(98766983500)).toBe("Rp 98.766.983.500");
    expect(formatCurrency(1250.75)).toBe("Rp 1.251");
    expect(formatCurrency(-5000)).toBe("Rp -5.000");
    expect(formatCurrency(-0.3)).toBe("Rp 0");
    expect(formatCurrency(NaN)).toBe("Rp 0");
  });

  it("follows the settings", () => {
    use("COMMA", 2);
    expect(formatCurrency(1250.755)).toBe("Rp 1,250.76");
    expect(formatCurrency(200313)).toBe("Rp 200,313.00");
    use("DOT", 1);
    expect(formatCurrency(999.96)).toBe("Rp 1.000,0");
    expect(shownAmount(12.34)).toBe(12.3);
  });

  it("writes plain numbers without needless decimals", () => {
    expect(formatNumber(1000)).toBe("1.000");
    expect(formatNumber(100)).toBe("100");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(1200.5)).toBe("1.200,5");
    expect(formatNumber(12.34, 1)).toBe("12,3");
    expect(formatNumber(1500, 0)).toBe("1.500");
    use("COMMA", 0);
    expect(formatNumber(1200.5)).toBe("1,200.5");
  });
});

describe("typing money", () => {
  it("adds the separators while typing", () => {
    expect(type("200313")).toEqual({ text: "200.313", value: 200313, caret: 7 });
    expect(type("0050")).toMatchObject({ text: "50", value: 50 });
    expect(type("")).toMatchObject({ text: "", value: null });
    expect(type("0")).toMatchObject({ text: "0", value: 0 });
  });

  it("leaves decimals out when the pharmacy shows none", () => {
    expect(type("1250,")).toMatchObject({ text: "1.250", value: 1250 });
  });

  it("starts the decimals with either separator key", () => {
    use("DOT", 2);
    expect(type("1250,5")).toMatchObject({ text: "1.250,5", value: 1250.5 });
    expect(type("1250.5")).toMatchObject({ text: "1.250,5", value: 1250.5 });
    expect(type("1250.559")).toMatchObject({ text: "1.250,55", value: 1250.55 });
    expect(type(",5")).toMatchObject({ text: "0,5", value: 0.5 });
    use("COMMA", 2);
    expect(type("1250.5")).toMatchObject({ text: "1,250.5", value: 1250.5 });
  });

  it("keeps the caret where the user is typing", () => {
    // 1.234 with a 9 typed after the 1
    expect(readTypedAmount("19.234", 2, "1.234")).toEqual({ text: "19.234", value: 19234, caret: 2 });
    // the last digit removed
    expect(readTypedAmount("1.23", 4, "1.234")).toEqual({ text: "123", value: 123, caret: 3 });
    // backspace on the separator itself changes nothing but the caret
    expect(readTypedAmount("1234", 1, "1.234")).toEqual({ text: "1.234", value: 1234, caret: 1 });
    // everything cleared
    expect(readTypedAmount("", 0, "5")).toEqual({ text: "", value: null, caret: 0 });
  });
});

it("reads pasted amounts in either style", () => {
  expect(["200.313", "Rp 1.250,50", "1,250.50", "200313.5", "abc"].map(parseNumber)).toEqual([200313, 1250.5, 1250.5, 200313.5, undefined]);
});
