// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's value formatters, from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `formatters.ts` and `valueText.ts`, as data. Astryx's `formatTick`,
 * `formatXValue` and `formatValue` take a function, such as its
 * `compactNumber` or `currency('$')`; here they take a `ValueFormat`, such as
 * `compactNumber` or `currency("$")` from this file, and `formatValueText`
 * applies it as Astryx's formatter would.
 *
 * Beyond Astryx's own formatters, `numberFormat` and `dateTimeFormat` take
 * `Intl` options, and `fileSize` writes bytes. A `dateTimeFormat` without
 * `timeZone` reads in the host's time zone, so a time of day can differ
 * between the server and the browser: set `timeZone` when both render it.
 *
 * Text is English and dates Gregorian, Astryx's defaults without a provider.
 * Left out: a custom format function, which data cannot carry, and the
 * calendar and locale Astryx's provider passes.
 */

import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import { LOCALE } from "./locale.ts";

const NumberFormatOptions = {
  style: Schema.optional(
    Schema.Literals(["decimal", "percent", "currency", "unit"]),
  ),
  currency: Schema.optional(Schema.String),
  currencyDisplay: Schema.optional(
    Schema.Literals(["symbol", "narrowSymbol", "code", "name"]),
  ),
  unit: Schema.optional(Schema.String),
  unitDisplay: Schema.optional(Schema.Literals(["short", "narrow", "long"])),
  notation: Schema.optional(
    Schema.Literals(["standard", "scientific", "engineering", "compact"]),
  ),
  compactDisplay: Schema.optional(Schema.Literals(["short", "long"])),
  signDisplay: Schema.optional(
    Schema.Literals(["auto", "never", "always", "exceptZero", "negative"]),
  ),
  useGrouping: Schema.optional(Schema.Boolean),
  minimumIntegerDigits: Schema.optional(Schema.Number),
  minimumFractionDigits: Schema.optional(Schema.Number),
  maximumFractionDigits: Schema.optional(Schema.Number),
  minimumSignificantDigits: Schema.optional(Schema.Number),
  maximumSignificantDigits: Schema.optional(Schema.Number),
};

const DateTimeFormatOptions = {
  dateStyle: Schema.optional(
    Schema.Literals(["full", "long", "medium", "short"]),
  ),
  timeStyle: Schema.optional(
    Schema.Literals(["full", "long", "medium", "short"]),
  ),
  weekday: Schema.optional(Schema.Literals(["long", "short", "narrow"])),
  era: Schema.optional(Schema.Literals(["long", "short", "narrow"])),
  year: Schema.optional(Schema.Literals(["numeric", "2-digit"])),
  month: Schema.optional(
    Schema.Literals(["numeric", "2-digit", "long", "short", "narrow"]),
  ),
  day: Schema.optional(Schema.Literals(["numeric", "2-digit"])),
  hour: Schema.optional(Schema.Literals(["numeric", "2-digit"])),
  minute: Schema.optional(Schema.Literals(["numeric", "2-digit"])),
  second: Schema.optional(Schema.Literals(["numeric", "2-digit"])),
  fractionalSecondDigits: Schema.optional(Schema.Literals([1, 2, 3])),
  hour12: Schema.optional(Schema.Boolean),
  hourCycle: Schema.optional(Schema.Literals(["h11", "h12", "h23", "h24"])),
  timeZone: Schema.optional(Schema.String),
  timeZoneName: Schema.optional(
    Schema.Literals([
      "short",
      "long",
      "shortOffset",
      "longOffset",
      "shortGeneric",
      "longGeneric",
    ]),
  ),
  dayPeriod: Schema.optional(Schema.Literals(["narrow", "short", "long"])),
};

export const ValueFormat = Schema.Union([
  /** `$1.5K`: the symbol after the sign, compact from 1000. */
  Schema.TaggedStruct("currency", { symbol: Schema.optional(Schema.String) }),
  /** `45%` from `0.45`, with at most one decimal. */
  Schema.TaggedStruct("percent", {}),
  /** `1.2K`, `1.5M`, `1T`, with at most one decimal. */
  Schema.TaggedStruct("compactNumber", {}),
  /** `Jan 5`. */
  Schema.TaggedStruct("shortDate", {}),
  /** `Jan 2024`. */
  Schema.TaggedStruct("monthYear", {}),
  /** `1,234.57` with `maximumFractionDigits: 2`: `Intl.NumberFormat`'s options. */
  Schema.TaggedStruct("number", NumberFormatOptions),
  /** `2:30 PM` with `hour` and `minute`: `Intl.DateTimeFormat`'s options. */
  Schema.TaggedStruct("dateTime", DateTimeFormatOptions),
  /** `1.5 MB`, `980 byte`: bytes in decimal units, with at most one decimal. */
  Schema.TaggedStruct("fileSize", {}),
]);
export type ValueFormat = typeof ValueFormat.Type;

type NumberFormat = Extract<ValueFormat, { readonly _tag: "number" }>;
type DateTimeFormat = Extract<ValueFormat, { readonly _tag: "dateTime" }>;

/** Astryx's `currency(symbol)`: `$1.5K`, `-$1.5K`, `€980`. Default `$`. */
export const currency = (symbol?: string): ValueFormat => ({
  _tag: "currency",
  symbol,
});
export const percent: ValueFormat = { _tag: "percent" };
export const compactNumber: ValueFormat = { _tag: "compactNumber" };
export const shortDate: ValueFormat = { _tag: "shortDate" };
export const monthYear: ValueFormat = { _tag: "monthYear" };

/**
 * A number in `Intl.NumberFormat`'s `options`: a plain decimal is
 * `numberFormat({ maximumFractionDigits: 2 })`, `1234.567` as `1,234.57`.
 */
export const numberFormat = (
  options: Omit<NumberFormat, "_tag">,
): ValueFormat => ({ _tag: "number", ...options });

/**
 * A date in `Intl.DateTimeFormat`'s `options`: a time of day is
 * `dateTimeFormat({ hour: "numeric", minute: "2-digit" })`, `2:30 PM`.
 * Without `timeZone` it reads in the host's time zone.
 */
export const dateTimeFormat = (
  options: Omit<DateTimeFormat, "_tag">,
): ValueFormat => ({ _tag: "dateTime", ...options });

/** Bytes in the largest decimal unit they reach: `1.5 MB`, `980 byte`. */
export const fileSize: ValueFormat = { _tag: "fileSize" };

/**
 * Formatters by their options, so axis ticks share one per format. The key is
 * the options' JSON with sorted keys, so equal options share a formatter.
 * Options Intl rejects, such as a `unit` style without a `unit`, give none,
 * and the value reads as given: a format never throws, as Astryx's don't.
 */
const cached = <O extends object, F>(make: (options: O) => F) => {
  const tryMake = Option.liftThrowable(make);
  const cache = new Map<string, Option.Option<F>>();
  return (options: O) => {
    const key = JSON.stringify(options, Object.keys(options).toSorted());
    let formatter = cache.get(key);
    if (formatter === undefined) {
      formatter = tryMake(options);
      cache.set(key, formatter);
    }
    return formatter;
  };
};
const numberFormatter = cached(
  (options: Intl.NumberFormatOptions) => new Intl.NumberFormat(LOCALE, options),
);
const dateTimeFormatter = cached(
  (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE, options),
);

const COMPACT: Intl.NumberFormatOptions = {
  notation: "compact",
  maximumFractionDigits: 1,
};

/** Decimal byte units, smallest first; unit `i` starts at `1000 ** i`. */
const FILE_SIZE_UNITS = [
  "byte",
  "kilobyte",
  "megabyte",
  "gigabyte",
  "terabyte",
  "petabyte",
] as const;

type Value = number | string;

/** The text of an empty value, or of a format that gives none. */
export const NO_DATA = "No data";

/** `value` as a number, or its own text when it is not a finite one. */
const numeric = (value: Value, format: (n: number) => string) => {
  const n = Number(value);
  return Number.isFinite(n) ? format(n) : String(value);
};

/** `n` in `options`, or `value` as given when Intl rejects them. */
const numberText = (
  value: Value,
  n: number,
  options: Intl.NumberFormatOptions,
) =>
  Option.match(numberFormatter(options), {
    onNone: () => String(value),
    onSome: (formatter) => formatter.format(n),
  });

/**
 * `value` as a date: epoch milliseconds, or a date string, where a bare
 * `YYYY-MM-DD` is local midnight so the day survives formatting west of UTC.
 * An impossible day, such as `2024-02-31`, is no date.
 */
const toDate = (value: Value) => {
  if (typeof value === "number") return new Date(value);
  const text = value.trim();
  if (text === "") return new Date(Number.NaN);
  const parts = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u.exec(
    text,
  )?.groups;
  if (parts !== undefined) {
    const year = Number(parts.year);
    const month = Number(parts.month);
    const day = Number(parts.day);
    const local = new Date(year, month - 1, day);
    return local.getFullYear() === year &&
      local.getMonth() === month - 1 &&
      local.getDate() === day
      ? local
      : new Date(Number.NaN);
  }
  const asNumber = Number(text);
  return new Date(Number.isFinite(asNumber) ? asNumber : text);
};

/** `value` as a date in `options` and `calendar`, or as given when no date. */
const dated = (
  value: Value,
  calendar: string,
  options: Intl.DateTimeFormatOptions,
) => {
  const date = toDate(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : Option.match(dateTimeFormatter({ ...options, calendar }), {
        onNone: () => String(value),
        onSome: (formatter) => formatter.format(date),
      });
};

/**
 * A present value in `format`, with the calendar Astryx passes a format.
 * Text that is no number or date stays as given.
 */
const formatPresent = (
  value: Value,
  format: ValueFormat,
  calendar: string,
): string =>
  Match.valueTags(format, {
    currency: ({ symbol = "$" }) =>
      numeric(value, (n) => {
        const abs = Math.abs(n);
        const body = numberText(value, abs, abs >= 1000 ? COMPACT : {});
        return `${n < 0 ? "-" : ""}${symbol}${body}`;
      }),
    percent: () =>
      numeric(value, (n) =>
        numberText(value, n, { style: "percent", maximumFractionDigits: 1 }),
      ),
    compactNumber: () => numeric(value, (n) => numberText(value, n, COMPACT)),
    shortDate: () => dated(value, calendar, { month: "short", day: "numeric" }),
    monthYear: () =>
      dated(value, calendar, { month: "short", year: "numeric" }),
    number: ({ _tag, ...options }) =>
      numeric(value, (n) => numberText(value, n, options)),
    dateTime: ({ _tag, ...options }) => dated(value, calendar, options),
    fileSize: () =>
      numeric(value, (n) => {
        // A value that rounds up to 1000 of a unit reads in the next one, so
        // 999,999 bytes read 1 MB, not 1,000 kB.
        const abs = Math.abs(n);
        const reached = Math.max(
          0,
          FILE_SIZE_UNITS.findLastIndex((_, i) => abs >= 1000 ** i),
        );
        const exponent =
          reached < FILE_SIZE_UNITS.length - 1 &&
          Math.round((abs / 1000 ** reached) * 10) / 10 >= 1000
            ? reached + 1
            : reached;
        return numberText(value, n / 1000 ** exponent, {
          style: "unit",
          unit: FILE_SIZE_UNITS[exponent],
          unitDisplay: "short",
          maximumFractionDigits: 1,
        });
      }),
  });

/**
 * A chart value as Astryx's tooltip, table and axis show it: "No data" when
 * it is empty, its text in `format`, or else `String(value)`.
 */
export const formatValueText = (
  value: Value | null | undefined,
  format: ValueFormat | undefined,
): string =>
  value === null || value === undefined
    ? NO_DATA
    : format === undefined
      ? String(value)
      : formatPresent(value, format, "gregory");
