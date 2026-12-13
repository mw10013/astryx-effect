// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Timestamp`, ported from Astryx 0.7.23 `Timestamp/Timestamp.tsx`,
 * `Timestamp/formatInstant.ts`, `Timestamp/formatRelativeTime.ts` and
 * `Timestamp/tooltipEntries.ts`: an instant written as text in a `Text`, a
 * `<time>` with an ISO `datetime`, inside a link when `href` is set. The
 * formats, the option bags and the styles are copied, since Astryx keeps
 * them private. Text is formatted in `LOCALE`, in the Gregorian calendar.
 *
 * A relative format, and `auto`, count from a reference instant. `now` gives
 * it. Without `now`, as in Astryx, the page first shows the full date and
 * time in UTC, then the mounted timestamp reads the clock and redraws. That
 * instant is in its own Model, as Effect UI puts state nobody outside
 * decides, so two such timestamps under one parent each need a `key`.
 * `isLive` reads the clock again on Astryx's intervals while the text is
 * relative. With `now`, the timestamp never reads the clock.
 *
 * An absolute format writes the time in `timezoneID`, else in the zone of
 * the host that draws it, as Astryx does, so a server-drawn absolute time
 * needs `timezoneID`.
 *
 * Left out: the hover card with the full date, its rows and copy buttons,
 * since the kit's card opens only from a link and previews where it leads;
 * a relative timestamp still carries the full date in its accessible name.
 * The pause of a live refresh while the time names the focused control;
 * calendars other than Gregorian; the check that `href` is a safe URL,
 * which `Link` leaves out too.
 */

import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

import {
  elementOf,
  type OmittedProps,
  relFor,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import {
  Text,
  type TextColor,
  type TextSize,
  type TextType,
  type TextWeight,
} from "./Text.ts";

// Copied from Astryx 0.7.23 `Timestamp/Timestamp.tsx`.
const styles = stylex.create({
  time: {
    display: "inline",
    fontFamily: "inherit",
    fontStyle: "normal",
    fontSize: "inherit",
    lineHeight: "inherit",
    color: "inherit",
    fontWeight: "inherit",
  },
  link: {
    color: "inherit",
    textDecoration: {
      default: "none",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": "underline",
      },
    },
  },
});

const TimestampFormat = Schema.Literals([
  "relative",
  "relative_short",
  "auto",
  "date",
  "date_long",
  "date_weekday",
  "date_time",
  "time",
  "system_date",
  "system_date_time",
  "system_time",
  "unix_seconds",
]);

/** How the instant is written: a relative phrase, `auto`, or a fixed instant. */
export type TimestampFormat = typeof TimestampFormat.Type;

/** The formats that write a phrase counted from now, "2 hours ago". */
type RelativeFormat = "relative" | "relative_short";

/** The formats that write a fixed instant, and `full`, the long one. */
type InstantFormat = Exclude<TimestampFormat, RelativeFormat | "auto"> | "full";

const isRelative = (format: TimestampFormat): format is RelativeFormat =>
  format === "relative" || format === "relative_short";

/** Whether the text depends on the current time. */
const countsFromNow = (format: TimestampFormat) =>
  format === "auto" || isRelative(format);

// Copied from Astryx 0.7.23 `Timestamp/formatInstant.ts` and the date
// formats of `utils/plainDate.ts`.
const TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
};

const INSTANT_OPTIONS: Readonly<
  Record<
    Exclude<InstantFormat, `system_${string}` | "unix_seconds">,
    Intl.DateTimeFormatOptions
  >
> = {
  full: {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  },
  date: { month: "short", day: "numeric", year: "numeric" },
  date_long: { year: "numeric", month: "long", day: "numeric" },
  date_weekday: {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  },
  date_time: {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...TIME_OPTIONS,
  },
  time: TIME_OPTIONS,
};

/** Which formats may name the zone: `full` always, these two on request. */
const NAMES_ZONE: ReadonlySet<InstantFormat> = new Set([
  "full",
  "date_time",
  "time",
]);

interface ZoneOptions {
  /** An IANA zone; the host's when left out. */
  readonly timeZone?: string | undefined;
  readonly isTimezoneShown?: boolean | undefined;
  readonly timeZoneName?: "short" | "long" | undefined;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Astryx's `formatInstant`: one instant in one fixed format. */
const formatInstant = (
  instant: DateTime.Utc,
  format: InstantFormat,
  zone: ZoneOptions,
): string => {
  if (format === "unix_seconds") {
    return String(Math.floor(DateTime.toEpochMillis(instant) / 1000));
  }
  if (format.startsWith("system_")) {
    const wall = DateTime.toParts(
      DateTime.setZone(
        instant,
        zone.timeZone === undefined
          ? DateTime.zoneMakeLocal()
          : DateTime.zoneMakeNamedUnsafe(zone.timeZone),
      ),
    );
    const date = `${String(wall.year)}-${pad(wall.month)}-${pad(wall.day)}`;
    const time = `${pad(wall.hour)}:${pad(wall.minute)}:${pad(wall.second)}`;
    return format === "system_date"
      ? date
      : format === "system_time"
        ? time
        : `${date} ${time}`;
  }
  const timeZoneName =
    format === "full"
      ? (zone.timeZoneName ?? "short")
      : zone.isTimezoneShown === true && NAMES_ZONE.has(format)
        ? "short"
        : undefined;
  return new Intl.DateTimeFormat(LOCALE, {
    ...INSTANT_OPTIONS[format as keyof typeof INSTANT_OPTIONS],
    timeZone: zone.timeZone,
    timeZoneName,
  }).format(DateTime.toDate(instant));
};

// Copied from Astryx 0.7.23 `Timestamp/formatRelativeTime.ts`: the tiers in
// seconds, and the skew under which a future instant still reads as now.
const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;
const FUTURE_SKEW_TOLERANCE = 30;

/** Astryx's `autoThreshold` default: seven days, in seconds. */
const DEFAULT_AUTO_THRESHOLD = 7 * DAY;

/** Seconds from `instant` to `now`, positive for the past. */
const secondsBefore = (instant: DateTime.Utc, now: DateTime.Utc) =>
  Math.round(
    (DateTime.toEpochMillis(now) - DateTime.toEpochMillis(instant)) / 1000,
  );

const RELATIVE_TIERS: readonly (readonly [
  number,
  number,
  Intl.RelativeTimeFormatUnit,
])[] = [
  [MINUTE, 1, "second"],
  [HOUR, MINUTE, "minute"],
  [DAY, HOUR, "hour"],
  [MONTH, DAY, "day"],
  [YEAR, MONTH, "month"],
  [Infinity, YEAR, "year"],
];

/** Astryx's `formatRelativeTime`: "2 hours ago" (`long`) or "2h ago" (`narrow`). */
const formatRelative = (
  diffSeconds: number,
  style: "long" | "narrow",
): string => {
  const abs = Math.abs(diffSeconds);
  if (abs < 10 || (diffSeconds < 0 && abs <= FUTURE_SKEW_TOLERANCE)) {
    return new Intl.RelativeTimeFormat(LOCALE, {
      numeric: "auto",
      style,
    }).format(0, "second");
  }
  const [, size, unit] =
    RELATIVE_TIERS.find(([below]) => abs < below) ?? RELATIVE_TIERS[5];
  const count = Math.floor(abs / size);
  const value = diffSeconds < 0 ? count : -count;
  // The long form keeps "yesterday"; the short form stays numeric, "1d ago".
  const numeric =
    style === "long" && unit === "day" && value === -1 ? "auto" : "always";
  return new Intl.RelativeTimeFormat(LOCALE, { numeric, style }).format(
    value,
    unit,
  );
};

/** The interval a live relative time reads the clock at, as Astryx's `getLiveInterval`. */
const liveInterval = (diffSeconds: number): Duration.Duration => {
  const abs = Math.abs(diffSeconds);
  if (abs < MINUTE) return Duration.seconds(1);
  if (abs < HOUR) return Duration.seconds(30);
  if (abs < DAY) return Duration.minutes(1);
  return Duration.minutes(5);
};

/** A named zone, or the host's for `local`, an unknown name or none. */
const resolveZone = (timezoneID: string | undefined): string | undefined =>
  timezoneID === undefined || timezoneID.toLowerCase() === "local"
    ? undefined
    : Option.getOrUndefined(
        Option.map(DateTime.zoneMakeNamed(timezoneID), (zone) => zone.id),
      );

/**
 * Astryx's reading of `value`: a number under 10¹² is seconds, a larger one
 * milliseconds, a string is parsed as `Date` parses it.
 */
const parseValue = (value: TimestampValue): Option.Option<DateTime.Utc> =>
  typeof value === "number"
    ? DateTime.make(value < 1e12 ? value * 1000 : value)
    : Option.map(DateTime.make(value), DateTime.toUtc);

/** The format a timestamp shows: `auto` resolved, `date_time` until the clock is read. */
const shownFormat = (
  format: TimestampFormat,
  diffSeconds: Option.Option<number>,
  autoThreshold: number,
): Exclude<TimestampFormat, "auto"> =>
  Option.match(diffSeconds, {
    onNone: () => (countsFromNow(format) ? "date_time" : format),
    onSome: (diff) =>
      format === "auto"
        ? Math.abs(diff) <= autoThreshold
          ? "relative"
          : "date_time"
        : format,
  });

/** What the `<time>` shows and, for a relative phrase, its accessible name. */
interface Written {
  readonly format: Exclude<TimestampFormat, "auto">;
  readonly text: string;
  readonly label: string | undefined;
}

const write = (
  instant: DateTime.Utc,
  props: TimestampProps,
  now: Option.Option<DateTime.Utc>,
): Written => {
  const requested = props.format ?? "auto";
  const diff = Option.map(now, (at) => secondsBefore(instant, at));
  const format = shownFormat(
    requested,
    diff,
    props.autoThreshold ?? DEFAULT_AUTO_THRESHOLD,
  );
  if (!isRelative(format)) {
    // Until the clock is read, the date and time in UTC, with its zone.
    const isPending = Option.isNone(diff) && countsFromNow(requested);
    return {
      format,
      label: undefined,
      text: formatInstant(
        instant,
        format,
        isPending
          ? { timeZone: "UTC", isTimezoneShown: true }
          : {
              timeZone: resolveZone(props.timezoneID),
              isTimezoneShown: props.isTimezoneShown,
            },
      ),
    };
  }
  const text = formatRelative(
    Option.getOrElse(diff, () => 0),
    format === "relative" ? "long" : "narrow",
  );
  // The spoken name spells the zone out, in the reader's own zone.
  const date = formatInstant(instant, "full", { timeZoneName: "long" });
  return { format, text, label: `${text}, ${date}` };
};

/** An instant: Astryx's string or number, or a `DateTime`. */
export type TimestampValue = string | number | DateTime.DateTime;

export interface TimestampProps {
  /** The instant: a `DateTime`, an ISO string, or epoch seconds or milliseconds. */
  readonly value: TimestampValue;
  /** `auto` by default: relative within `autoThreshold`, else `date_time`. */
  readonly format?: TimestampFormat | undefined;
  /** The IANA zone absolute formats write in, such as `UTC`; the host's by default. */
  readonly timezoneID?: string | undefined;
  /** Seconds within which `auto` is relative; seven days by default. */
  readonly autoThreshold?: number | undefined;
  /** Appends the zone's abbreviation to `date_time` and `time`. */
  readonly isTimezoneShown?: boolean | undefined;
  /** Reads the clock again while the text is relative. */
  readonly isLive?: boolean | undefined;
  /** The instant a relative format counts from; the clock's when left out. */
  readonly now?: DateTime.Utc | undefined;
  /** `supporting` by default. */
  readonly type?: TextType | undefined;
  readonly size?: TextSize | undefined;
  /** `secondary` by default. */
  readonly color?: TextColor | undefined;
  readonly weight?: TextWeight | undefined;
  /** Makes the time a link, such as a comment's permalink. */
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
}

export const TimestampOmittedProps = {
  hasTooltip: {
    rule: "out-of-scope",
    reason:
      "No hover card: the kit's card opens only from a link and previews where it leads.",
  },
  tooltipEntries: {
    rule: "out-of-scope",
    reason: "The hover card's rows; there is no hover card.",
  },
  as: {
    rule: "react-runtime",
    reason: "A React router component drawn in place of the `<a>`.",
  },
} satisfies OmittedProps;

const TimestampMessage = UiSchema.TaggedEnum({
  ReadClock: { now: Schema.DateTimeUtc },
});

/** The clock: read once it mounts, and again on Astryx's intervals while live. */
const Clock = Html.component({
  name: "AstryxTimestamp",
  props: Schema.Struct({
    value: Schema.DateTimeUtc,
    format: TimestampFormat,
    autoThreshold: Schema.Number,
    isLive: Schema.Boolean,
  }),
  model: Schema.Struct({ now: Schema.Option(Schema.DateTimeUtc) }),
  message: TimestampMessage,
  restore: false,
}).make({
  init: () => ({ now: Option.none() }),
  update: ($, { now }) => $.evolve({ now: () => Option.some(now) }),
  subscriptions: ({ model, props }) => {
    const read = Effect.map(DateTime.now, (now) =>
      TimestampMessage.ReadClock({ now }),
    );
    if (Option.isNone(model.now)) {
      return [Subscription.make("clock", Stream.fromEffect(read))];
    }
    const diff = secondsBefore(props.value, model.now.value);
    const live =
      props.isLive &&
      isRelative(
        shownFormat(props.format, Option.some(diff), props.autoThreshold),
      );
    return [
      live &&
        Subscription.make(
          "live",
          Duration.toMillis(liveInterval(diff)),
          (millis) => Stream.fromEffectSchedule(read, Schedule.spaced(millis)),
        ),
    ];
  },
  parts: (_p, model) => ({ now: model.now }),
});

/** The `<time>`, in a link when `href` is set, in Astryx's `Text`. */
const draw = <M>(
  h: Html.H<M>,
  instant: DateTime.Utc,
  props: TimestampProps,
  now: Option.Option<DateTime.Utc>,
) => {
  const written = write(instant, props, now);
  const time = withStyleX(elementOf(h, "time"), styles.time)
    .attr("datetime", DateTime.formatIso(instant))
    .attr("aria-label", written.label)
    .children(written.text);
  return withThemeProps(
    Text(h, {
      type: props.type ?? "supporting",
      size: props.size,
      color: props.color ?? "secondary",
      weight: props.weight,
    }),
    "timestamp",
    { format: written.format },
  ).children(
    props.href === undefined
      ? time
      : withStyleX(elementOf(h, "a"), [
          focusOutlineStyles.focusVisible,
          styles.link,
        ])
          .attr("href", props.href)
          .attr("target", props.target)
          .attr("rel", relFor(props.target, props.rel))
          .children(time),
  );
};

/**
 * An instant as text, in Astryx's `supporting` type and `secondary` color.
 * Draws nothing for a `value` that is no instant, as Astryx does.
 */
export const Timestamp = <M>(
  h: Html.H<M>,
  props: TimestampProps & {
    /** Names a timestamp that reads the clock under its parent. */
    readonly key?: string | undefined;
  },
) =>
  Option.match(parseValue(props.value), {
    onNone: () => null,
    onSome: (instant) => {
      const format = props.format ?? "auto";
      return props.now !== undefined || !countsFromNow(format)
        ? draw(h, instant, props, Option.fromNullishOr(props.now))
        : Clock(h, {
            key: props.key,
            props: {
              value: instant,
              format,
              autoThreshold: props.autoThreshold ?? DEFAULT_AUTO_THRESHOLD,
              isLive: props.isLive === true,
            },
            view: (clock) => draw(h, instant, props, clock.now),
          });
    },
  });
