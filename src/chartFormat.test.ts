import { assert, describe, it } from "@effect/vitest";

import {
  compactNumber,
  currency,
  dateTimeFormat,
  fileSize,
  formatValueText,
  fullNumber,
  monthYear,
  numberFormat,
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

  it("writes currency and numbers in full when asked", () => {
    const full = currency("$", { compact: false, minimumFractionDigits: 2 });
    assert.deepStrictEqual(texts(full, [1_234_567, -0.0001]), [
      "$1,234,567.00",
      "$0.00",
    ]);
    assert.deepStrictEqual(texts(fullNumber(), [1_234_567.5]), ["1,234,567.5"]);
  });

  it("writes no minus sign on a number that rounds to zero", () => {
    assert.deepStrictEqual(texts(compactNumber, [-0.04]), ["0"]);
    assert.deepStrictEqual(texts(percent, [-0.0004]), ["0%"]);
    assert.deepStrictEqual(texts(currency(), [-0.0001]), ["$0"]);
  });

  it("reads blank text as No data in a number format", () => {
    assert.deepStrictEqual(texts(compactNumber, [" "]), ["No data"]);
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

  it("writes a number in the Intl options it carries", () => {
    assert.deepStrictEqual(
      texts(numberFormat({ maximumFractionDigits: 2 }), [1234.567, -0.5, "12"]),
      ["1,234.57", "-0.5", "12"],
    );
    assert.deepStrictEqual(
      texts(
        numberFormat({
          style: "unit",
          unit: "millisecond",
          unitDisplay: "short",
          signDisplay: "exceptZero",
        }),
        [250, 0],
      ),
      ["+250 ms", "0 ms"],
    );
    assert.deepStrictEqual(
      texts(numberFormat({ style: "currency", currency: "EUR" }), [9.5]),
      ["€9.50"],
    );
  });

  it("writes a time of day in the time zone it names", () => {
    const timeOfDay = dateTimeFormat({
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    });
    assert.deepStrictEqual(
      texts(timeOfDay, [Date.UTC(2024, 0, 5, 14, 30), "2024-01-05T09:05:00Z"]),
      ["2:30 PM", "9:05 AM"],
    );
    assert.deepStrictEqual(
      texts(dateTimeFormat({ dateStyle: "medium", timeZone: "UTC" }), [
        Date.UTC(2024, 2, 12),
      ]),
      ["Mar 12, 2024"],
    );
  });

  it("writes a bare day in a named time zone as that day", () => {
    assert.strictEqual(
      formatValueText(
        "2024-01-05",
        dateTimeFormat({ dateStyle: "medium", timeZone: "Asia/Tokyo" }),
      ),
      "Jan 5, 2024",
    );
  });

  it("reads a value as given when Intl rejects the options", () => {
    assert.deepStrictEqual(
      [
        formatValueText(12, numberFormat({ style: "unit" })),
        formatValueText(12, numberFormat({ style: "currency" })),
        formatValueText(0, dateTimeFormat({ timeZone: "Nowhere/Nothing" })),
      ],
      ["12", "12", "0"],
    );
  });

  it("writes bytes in the largest decimal unit they reach", () => {
    assert.deepStrictEqual(
      texts(
        fileSize,
        [
          0, 999, 1000, 1_500_000, 999_949, 999_999, 1e9, 1e12, 1e15, 2.5e18,
          -1_500_000, -980, 0.5, 999.94, 999.95,
        ],
      ),
      [
        "0 B",
        "999 B",
        "1 kB",
        "1.5 MB",
        "999.9 kB",
        "1 MB",
        "1 GB",
        "1 TB",
        "1 PB",
        "2,500 PB",
        "-1.5 MB",
        "-980 B",
        "0.5 B",
        "999.9 B",
        "1 kB",
      ],
    );
  });

  it("keeps a value the new formats cannot read as given, and an empty one as No data", () => {
    const timeOfDay = dateTimeFormat({ hour: "numeric", timeZone: "UTC" });
    for (const format of [numberFormat({}), timeOfDay, fileSize]) {
      assert.strictEqual(formatValueText("n/a", format), "n/a");
      assert.strictEqual(formatValueText(null, format), "No data");
      assert.strictEqual(formatValueText(undefined, format), "No data");
    }
  });
});
