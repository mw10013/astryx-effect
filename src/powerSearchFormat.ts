// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * How a `PowerSearch` filter reads, after Astryx 0.7.35
 * `PowerSearch/formatTokenValue.ts`, `relativeDateOptions.ts` and
 * `powerSearchDateZone.ts`.
 */

import * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";

import { LOCALE } from "./locale.ts";
import {
  type DateRelativeOperatorValue,
  type DateTimeRange,
  type EnumItem,
  type FilterValue,
  type OperatorValue,
  type PowerSearchField,
  type PowerSearchFilter,
  type PowerSearchOperator,
  resolveDateTimeRangePart,
} from "./powerSearchConfig.ts";

/**
 * The zone a date value is read and written in: a calendar day is midnight in
 * `timezoneID`, else the UTC day, and a value with a time of day shows in
 * `timezoneID`, else in the viewer's zone.
 */
export const dateZone = (
  timezoneID: string | undefined,
  isDateOnly: boolean,
): DateTime.TimeZone => {
  if (timezoneID !== undefined && timezoneID !== "") {
    return DateTime.zoneMakeNamedUnsafe(timezoneID);
  }
  return isDateOnly
    ? DateTime.zoneMakeNamedUnsafe("UTC")
    : DateTime.zoneMakeLocal();
};

const pad = (part: number) => String(part).padStart(2, "0");

/** The day and the `HH:MM` that `zone` shows at an instant. */
export const wallClockOf = (
  unixSeconds: number,
  zone: DateTime.TimeZone,
): { readonly day: DateTime.Utc; readonly time: string } => {
  const { year, month, day, hour, minute } = DateTime.toParts(
    DateTime.setZone(DateTime.makeUnsafe(unixSeconds * 1000), zone),
  );
  return {
    day: DateTime.makeUnsafe({ year, month, day }),
    time: `${pad(hour)}:${pad(minute)}`,
  };
};

/** The instant `zone` shows `day` and `time` at, in Unix seconds. */
export const unixSecondsOfWallClock = (
  day: DateTime.Utc,
  zone: DateTime.TimeZone,
  time = "00:00",
): number => {
  const { year, month, day: date } = DateTime.toPartsUtc(day);
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  return Math.floor(
    DateTime.toEpochMillis(
      DateTime.makeZonedUnsafe(
        { year, month, day: date, hour, minute },
        { timeZone: zone, adjustForTimeZone: true },
      ),
    ) / 1000,
  );
};

const RELATIVE_DATES = [
  { unit: "day", amounts: [1, 3, 7, 14, 30] },
  { unit: "week", amounts: [1, 2, 4] },
  { unit: "month", amounts: [1, 3, 6, 12] },
] as const;

/** The dates a `date_relative` operator offers, in order. */
export const relativeDateOptions = ({
  isPastAllowed = true,
  isFutureAllowed = true,
}: DateRelativeOperatorValue): readonly EnumItem[] =>
  RELATIVE_DATES.flatMap(({ unit, amounts }) =>
    amounts.flatMap((amount) => {
      const count = `${String(amount)} ${unit}${amount === 1 ? "" : "s"}`;
      const key = `${String(amount)}${unit.charAt(0)}`;
      return [
        ...(isPastAllowed
          ? [{ value: `${key}_ago`, label: `${count} ago` }]
          : []),
        ...(isFutureAllowed
          ? [{ value: `${key}_from_now`, label: `${count} from now` }]
          : []),
      ];
    }),
  );

const LIST = new Intl.ListFormat(LOCALE, {
  type: "conjunction",
  style: "narrow",
});

const DAY_FORMAT = {
  year: "numeric",
  month: "short",
  day: "numeric",
} as const satisfies Intl.DateTimeFormatOptions;

const splitter = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });

const truncate = (text: string, limit: number): string => {
  const characters = Array.from(
    splitter.segment(text),
    ({ segment }) => segment,
  );
  return characters.length <= limit + 3
    ? text
    : `${characters.slice(0, limit).join("")}...`;
};

const labelOf = (values: readonly EnumItem[], value: string): string =>
  values.find((item) => item.value === value)?.label ?? value;

const countOf = (count: number, noun: string): string =>
  `${String(count)} ${noun}${count === 1 ? "" : "s"}`;

const formatList = (
  labels: readonly string[],
  limit: number,
): string | undefined => {
  const [first, ...rest] = labels;
  if (first === undefined) return undefined;
  if (rest.length === 0) return truncate(first, limit);
  return labels.join("").length > limit
    ? countOf(labels.length, "item")
    : LIST.format(labels);
};

/** Whether a range names a day only once the present is known. */
export const readsClock = ({ start, end }: DateTimeRange): boolean =>
  start.type !== "ABSOLUTE" || end.type !== "ABSOLUTE";

const formatRange = (
  range: DateTimeRange,
  timezoneID: string | undefined,
  now: Option.Option<DateTime.Utc>,
): string => {
  if (readsClock(range) && Option.isNone(now)) return "date range";
  const at = Option.getOrElse(now, () => DateTime.makeUnsafe(0));
  const [start, end] = [range.start, range.end].map((part) =>
    DateTime.toDate(
      DateTime.makeUnsafe(resolveDateTimeRangePart(part, at) * 1000),
    ),
  ) as [Date, Date];
  return new Intl.DateTimeFormat(LOCALE, {
    ...DAY_FORMAT,
    timeZone: DateTime.zoneToString(dateZone(timezoneID, true)),
  }).formatRange(start, end);
};

export interface FormatFilterOptions {
  /** The longest text, in characters; a longer one is cut or counted. */
  readonly maxLength: number;
  readonly timezoneID?: string | undefined;
  /** The present, which a relative range needs to name its days. */
  readonly now: Option.Option<DateTime.Utc>;
}

/** A value as its token reads; `undefined` when there is nothing to read. */
export const formatFilterValue = (
  operatorValue: OperatorValue,
  value: FilterValue,
  { maxLength, timezoneID, now }: FormatFilterOptions,
): string | undefined => {
  switch (value.type) {
    case "empty": {
      return undefined;
    }
    case "string": {
      return truncate(value.value, maxLength);
    }
    case "integer":
    case "float": {
      return String(value.value);
    }
    case "enum": {
      return truncate(
        operatorValue.type === "enum"
          ? labelOf(operatorValue.values, value.value)
          : value.value,
        maxLength,
      );
    }
    case "string_list": {
      return formatList(value.value, maxLength);
    }
    case "enum_list": {
      return operatorValue.type === "enum_list" || value.value.length < 2
        ? formatList(
            value.value.map((item) =>
              operatorValue.type === "enum_list"
                ? labelOf(operatorValue.values, item)
                : item,
            ),
            maxLength,
          )
        : countOf(value.value.length, "item");
    }
    case "entity_list": {
      return formatList(
        value.value.map(({ label }) => label),
        maxLength,
      );
    }
    case "time": {
      return value.value;
    }
    case "date_absolute": {
      const isDateOnly =
        operatorValue.type !== "date_absolute" ||
        operatorValue.isDateOnly !== false;
      return truncate(
        new Intl.DateTimeFormat(LOCALE, {
          ...DAY_FORMAT,
          ...(isDateOnly ? {} : { hour: "numeric", minute: "2-digit" }),
          timeZone: DateTime.zoneToString(dateZone(timezoneID, isDateOnly)),
        }).format(
          DateTime.toDate(DateTime.makeUnsafe(value.unixSeconds * 1000)),
        ),
        maxLength,
      );
    }
    case "date_relative": {
      return truncate(
        operatorValue.type === "date_relative"
          ? labelOf(relativeDateOptions(operatorValue), value.value)
          : value.value,
        maxLength,
      );
    }
    case "date_range": {
      return truncate(formatRange(value.value, timezoneID, now), maxLength);
    }
    case "custom": {
      return operatorValue.type === "custom"
        ? truncate(operatorValue.getString(value.value), maxLength)
        : value.value;
    }
    case "nested": {
      return countOf(value.value.length, "filter");
    }
  }
};

/** A filter's token: its field and operator, its value, and both together. */
export interface FilterText {
  readonly label: string;
  readonly value: string | undefined;
  readonly full: string;
}

const MIN_VALUE_LENGTH = 10;

/** A filter's text; a field the config no longer has reads as its key. */
export const filterTextOf = (
  filter: PowerSearchFilter,
  field: PowerSearchField | undefined,
  operator: PowerSearchOperator | undefined,
  options: FormatFilterOptions,
): FilterText => {
  const fieldLabel = field?.label ?? filter.field;
  const operatorLabel = operator?.label ?? "";
  const label =
    operatorLabel === "" ? fieldLabel : `${fieldLabel}: ${operatorLabel}`;
  const value =
    operator &&
    formatFilterValue(operator.value, filter.value, {
      ...options,
      maxLength: Math.max(
        options.maxLength - fieldLabel.length - operatorLabel.length,
        MIN_VALUE_LENGTH,
      ),
    });
  return {
    label,
    value,
    full: value === undefined ? label : `${label} ${value}`,
  };
};
