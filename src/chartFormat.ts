// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's value formatters, from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `formatters.ts` and `valueText.ts`, as data. Astryx's `formatTick`,
 * `formatXValue` and `formatValue` take a function, such as its
 * `compactNumber` or `currency('$')`; here they take a `ValueFormat`, such as
 * `compactNumber` or `currency("$")` from this file, and `formatValueText`
 * applies it as Astryx's formatter would.
 *
 * Text is English and dates Gregorian, Astryx's defaults without a provider.
 * Left out: a custom format function, and the calendar and locale Astryx's
 * provider passes.
 */

import * as Match from "effect/Match";
import * as Schema from "effect/Schema";

import { LOCALE } from "./locale.ts";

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
]);
export type ValueFormat = typeof ValueFormat.Type;

/** Astryx's `currency(symbol)`: `$1.5K`, `-$1.5K`, `€980`. Default `$`. */
export const currency = (symbol?: string): ValueFormat => ({
  _tag: "currency",
  symbol,
});
export const percent: ValueFormat = { _tag: "percent" };
export const compactNumber: ValueFormat = { _tag: "compactNumber" };
export const shortDate: ValueFormat = { _tag: "shortDate" };
export const monthYear: ValueFormat = { _tag: "monthYear" };

const compact = new Intl.NumberFormat(LOCALE, {
  notation: "compact",
  maximumFractionDigits: 1,
});
const percentFormat = new Intl.NumberFormat(LOCALE, {
  style: "percent",
  maximumFractionDigits: 1,
});
const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  calendar: "gregory",
});
const monthYearFormat = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  year: "numeric",
  calendar: "gregory",
});
const plain = new Intl.NumberFormat(LOCALE);

type Value = number | string;

/** The text of an empty value, or of a format that gives none. */
export const NO_DATA = "No data";

/** `value` as a number, or its own text when it is not a finite one. */
const numeric = (value: Value, format: (n: number) => string) => {
  const n = Number(value);
  return Number.isFinite(n) ? format(n) : String(value);
};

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

const dated = (value: Value, format: Intl.DateTimeFormat) => {
  const date = toDate(value);
  return Number.isNaN(date.getTime()) ? String(value) : format.format(date);
};

/** A present value in `format`; text that is no number or date stays as given. */
const formatPresent = (value: Value, format: ValueFormat): string =>
  Match.valueTags(format, {
    currency: ({ symbol = "$" }) =>
      numeric(value, (n) => {
        const abs = Math.abs(n);
        const body = abs >= 1000 ? compact.format(abs) : plain.format(abs);
        return `${n < 0 ? "-" : ""}${symbol}${body}`;
      }),
    percent: () => numeric(value, (n) => percentFormat.format(n)),
    compactNumber: () => numeric(value, (n) => compact.format(n)),
    shortDate: () => dated(value, shortDateFormat),
    monthYear: () => dated(value, monthYearFormat),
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
      : formatPresent(value, format);
