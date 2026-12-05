import { assert, describe, it } from "@effect/vitest";

import {
  compactNumber,
  currency,
  formatValueText,
  monthYear,
  percent,
  shortDate,
  type ValueFormat,
} from "./chartFormat.ts";

const texts = (format: ValueFormat, values: readonly (number | string)[]) =>
  values.map((value) => formatValueText(value, format));

describe("formatValueText", () => {
  it("reads an empty value as No data, in any format", () => {
    assert.strictEqual(formatValueText(null, currency()), "No data");
    assert.strictEqual(formatValueText(undefined, undefined), "No data");
  });

  it("reads a value without a format as its own text", () => {
    assert.strictEqual(formatValueText(0.5, undefined), "0.5");
    assert.strictEqual(formatValueText("Jan", undefined), "Jan");
  });

  it("writes currency with the sign before the symbol, compact from 1000", () => {
    assert.deepStrictEqual(texts(currency(), [1500, -1500, 980.5, 0]), [
      "$1.5K",
      "-$1.5K",
      "$980.5",
      "$0",
    ]);
    assert.deepStrictEqual(texts(currency("€"), [2_000_000]), ["€2M"]);
  });

  it("writes a ratio as a percent with at most one decimal", () => {
    assert.deepStrictEqual(texts(percent, [0.45, 1.2, 0.005]), [
      "45%",
      "120%",
      "0.5%",
    ]);
  });

  it("writes large numbers compactly", () => {
    assert.deepStrictEqual(
      texts(compactNumber, [1200, 1_500_000, 1e12, "1200"]),
      ["1.2K", "1.5M", "1T", "1.2K"],
    );
  });

  it("keeps a value that is no finite number as it is", () => {
    assert.deepStrictEqual(
      texts(compactNumber, ["Jan", Number.POSITIVE_INFINITY]),
      ["Jan", "Infinity"],
    );
    assert.deepStrictEqual(texts(currency(), [Number.NaN]), ["NaN"]);
  });

  it("writes a bare date as that calendar day, and epoch milliseconds as theirs", () => {
    assert.deepStrictEqual(texts(shortDate, ["2024-01-05"]), ["Jan 5"]);
    assert.deepStrictEqual(texts(monthYear, ["2024-01-05"]), ["Jan 2024"]);
    assert.deepStrictEqual(
      texts(shortDate, [new Date(2024, 2, 12).getTime()]),
      ["Mar 12"],
    );
  });

  it("keeps an impossible or unreadable date as given", () => {
    assert.deepStrictEqual(texts(shortDate, ["2024-02-31", "soon", ""]), [
      "2024-02-31",
      "soon",
      "",
    ]);
  });
});
