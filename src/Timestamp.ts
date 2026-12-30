// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Timestamp`, ported from Astryx 0.7.35 `Timestamp/Timestamp.tsx`,
 * `Timestamp/formatInstant.ts`, `Timestamp/formatRelativeTime.ts` and
 * `Timestamp/tooltipEntries.ts`: an instant written as text in a `Text`, a
 * `<time>` with an ISO `datetime`, inside a link when `href` is set. The
 * formats, the option bags and the styles are copied, since Astryx keeps
 * them private. Relative text uses the scoped locale. Localized dates also
 * use the scoped calendar. The system and epoch formats have fixed shapes.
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
 * A relative timestamp, or one with `tooltipEntries`, opens Astryx's hover
 * card on hover and keyboard focus, unless `hasTooltip` is `false`: the full
 * date in the reader's zone, copyable, or one row per entry. Its behavior is
 * the kit's `PreviewCard`, as `HoverCard` draws it, with the card's open
 * state and each row's copy status in the timestamp's Model, so such a
 * timestamp is an instance and two under one parent each need a `key`. The
 * kit's trigger is an `<a>`: the link when `href` is set, else an `<a>`
 * with no `href` around the `<time>`, which is generic, as Astryx's
 * `<time>` is, and takes the tab stop Astryx gives the `<time>`. A copy
 * button writes its row's text with `CodeBlock`'s `CopyCode`.
 *
 * Left out: the card's `dialog` role and name, and the trigger's
 * `aria-controls`, `aria-haspopup` and `aria-expanded`, since the kit's
 * popup has no role, as `HoverCard` leaves them out; the kit's 600 and 300
 * millisecond delays stay, as does its opening only on focus that shows a
 * ring; Astryx's 1.5 seconds
 * of copied feedback, where `CopyCode` keeps two. The pause of a live
 * refresh while the time names the focused control; the check that `href`
 * is a safe URL, which `Link` leaves out too.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as PreviewCard from "effect/ui/kit/PreviewCard";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

import { Announcement } from "./Announcement.ts";
import { CopyCode } from "./CodeBlock.ts";
import { hoverCardSurface } from "./HoverCard.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  layerGutter,
  type OmittedProps,
  relFor,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { calendarOf, directionFor, localeOf } from "./locale.ts";
import { scopeReads } from "./scope.ts";
import {
  Text,
  type TextColor,
  type TextSize,
  type TextType,
  type TextWeight,
} from "./Text.ts";
import { Tooltip } from "./Tooltip.ts";
import { VisuallyHidden, visuallyHiddenStyles } from "./VisuallyHidden.ts";

// Copied from Astryx 0.7.35 `Timestamp/Timestamp.tsx`.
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
  // The port's: the box around the timestamp and its card, which draws
  // nothing, as `HoverCard`'s wrapper.
  wrapperContents: {
    display: "contents",
  },
});

// Copied from Astryx 0.7.35 `Timestamp/TimestampHoverCard.tsx`: the card's
// `<dl>` grid, one column each for the labels, the values and the copy
// buttons that some row has.
const cardStyles = stylex.create({
  dl: {
    display: "grid",
    alignItems: "center",
    columnGap: spacingVars["--spacing-4"],
    rowGap: spacingVars["--spacing-2"],
    margin: 0,
    padding: 0,
  },
  row: {
    display: "contents",
  },
  label: {
    color: colorVars["--color-text-secondary"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    margin: 0,
    padding: 0,
    whiteSpace: "nowrap",
  },
  value: {
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    margin: 0,
    padding: 0,
    whiteSpace: "nowrap",
  },
  valueCells: {
    gridColumn: "span 2",
    display: {
      default: "flex",
      "@supports (grid-template-columns: subgrid)": "grid",
    },
    justifyContent: "space-between",
    gridTemplateColumns: "subgrid",
    alignItems: "center",
  },
  action: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  labelValueAction: { gridTemplateColumns: "auto 1fr auto" },
  labelValue: { gridTemplateColumns: "auto 1fr" },
  valueAction: { gridTemplateColumns: "1fr auto" },
  valueOnly: { gridTemplateColumns: "1fr" },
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

/** How a hover card row writes the instant: a fixed format, `full` by default. */
export type TimestampTooltipFormat = InstantFormat;

const isRelative = (format: TimestampFormat): format is RelativeFormat =>
  format === "relative" || format === "relative_short";

/** Whether the text depends on the current time. */
const countsFromNow = (format: TimestampFormat) =>
  format === "auto" || isRelative(format);

// Copied from Astryx 0.7.35 `Timestamp/formatInstant.ts` and the date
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
  readonly calendar?: Intl.DateTimeFormatOptions["calendar"];
}

const pad = (n: number) => String(n).padStart(2, "0");
const isSystemFormat = (format: TimestampFormat | InstantFormat) =>
  format.startsWith("system_") || format === "unix_seconds";
const textDirection = (h: object, format: TimestampFormat | InstantFormat) =>
  isSystemFormat(format) ? "ltr" : directionFor(localeOf(h));

/** Astryx's `formatInstant`: one instant in one fixed format. */
const formatInstant = (
  h: object,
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
  return new Intl.DateTimeFormat(localeOf(h), {
    ...INSTANT_OPTIONS[format as keyof typeof INSTANT_OPTIONS],
    calendar: zone.calendar ?? calendarOf(h),
    timeZone: zone.timeZone,
    timeZoneName,
  }).format(DateTime.toDate(instant));
};

// Copied from Astryx 0.7.35 `Timestamp/formatRelativeTime.ts`: the tiers in
// seconds, and the skew under which a future instant still reads as now.
const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;
const FUTURE_SKEW_TOLERANCE = 30;

/** Astryx's `autoThreshold` default: seven days, in seconds. */
const DEFAULT_AUTO_THRESHOLD = 7 * DAY;

/** Seconds from `instant` to `now`, positive for the past. */
const secondsBefore = (instant: DateTime.Utc, now: DateTime.Utc) =>
  Math.round(
    (DateTime.toEpochMillis(now) - DateTime.toEpochMillis(instant)) / 1000,
  );

const localDate = (instant: DateTime.Utc) =>
  DateTime.removeTime(DateTime.setZone(instant, DateTime.zoneMakeLocal()));

const monthsBetween = (a: DateTime.Utc, b: DateTime.Utc) => {
  const from = DateTime.min(a, b);
  const to = DateTime.max(a, b);
  const [start, end] = [DateTime.toPartsUtc(from), DateTime.toPartsUtc(to)];
  const months = (end.year - start.year) * 12 + end.month - start.month;
  return DateTime.isGreaterThan(DateTime.add(from, { months }), to)
    ? months - 1
    : months;
};

/** Astryx's `formatRelativeTime`: "2 hours ago" (`long`) or "2h ago" (`narrow`). */
const formatRelative = (
  h: object,
  instant: DateTime.Utc,
  now: DateTime.Utc,
  style: "long" | "narrow",
): string => {
  const diff = secondsBefore(instant, now);
  const abs = Math.abs(diff);
  const say = (
    count: number,
    unit: Intl.RelativeTimeFormatUnit,
    numeric: "always" | "auto" = "always",
  ) =>
    new Intl.RelativeTimeFormat(localeOf(h), { numeric, style }).format(
      diff < 0 ? count : -count,
      unit,
    );
  if (abs < 10 || (diff < 0 && abs <= FUTURE_SKEW_TOLERANCE)) {
    return say(0, "second", "auto");
  }
  if (abs < MINUTE) return say(abs, "second");
  if (abs < HOUR) return say(Math.floor(abs / MINUTE), "minute");
  const date = localDate(instant);
  const today = localDate(now);
  // Past days are calendar days, so none have passed late on a 25-hour day.
  const days =
    diff < 0
      ? Math.floor(abs / DAY)
      : Duration.toDays(DateTime.distance(date, today));
  if (abs < DAY || days === 0) return say(Math.floor(abs / HOUR), "hour");
  const months = monthsBetween(date, today);
  if (months >= 12) return say(Math.floor(months / 12), "year");
  if (months >= 1) return say(months, "month");
  // The long form keeps "yesterday"; the short form stays numeric, "1d ago".
  const isYesterday = style === "long" && diff > 0 && days === 1;
  return say(days, "day", isYesterday ? "auto" : "always");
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

/** The long name of the zone an instant is written in, "Coordinated Universal Time". */
const zoneName = (
  h: object,
  instant: DateTime.Utc,
  timeZone: string | undefined,
) =>
  new Intl.DateTimeFormat(localeOf(h), { timeZoneName: "long", timeZone })
    .formatToParts(DateTime.toDate(instant))
    .find((part) => part.type === "timeZoneName")?.value ?? "";

/** One row of the hover card: an instant in one zone and format. */
export interface TimestampTooltipEntry {
  /** The IANA zone, `local` for the reader's; the timestamp's `timezoneID` by default. */
  readonly timezoneID?: string | undefined;
  /** `full` by default. */
  readonly format?: TimestampTooltipFormat | undefined;
  readonly label?: string | undefined;
  /** Draws a button that copies the row's text. */
  readonly isCopyable?: boolean | undefined;
}

/** A drawn row: Astryx's `TimestampTooltipLine`. */
interface CardLine {
  readonly label: string | undefined;
  readonly value: string;
  readonly direction: "ltr" | "rtl";
  /** Names a row without a label, out of sight. */
  readonly zoneName: string;
  readonly isCopyable: boolean;
}

/**
 * Astryx's `formatTooltipLines`: one row per entry. A row names its zone
 * when the card shows several zones or the entry names one.
 */
const cardLines = (
  h: object,
  instant: DateTime.Utc,
  entries: readonly TimestampTooltipEntry[] | undefined,
  timezoneID: string | undefined,
): readonly CardLine[] => {
  if (entries === undefined) {
    return [
      {
        label: undefined,
        value: formatInstant(h, instant, "full", {}),
        direction: textDirection(h, "full"),
        zoneName: zoneName(h, instant, undefined),
        isCopyable: true,
      },
    ];
  }
  const fallback = resolveZone(timezoneID);
  const zones = entries.map((entry) =>
    entry.timezoneID === undefined ? fallback : resolveZone(entry.timezoneID),
  );
  const keys = new Set(
    [...zones, ...(fallback === undefined ? [] : [fallback])].map(
      (zone) => zone?.toLowerCase() ?? "local",
    ),
  );
  return entries.map((entry, index) => {
    const timeZone = zones[index];
    const format = entry.format ?? "full";
    return {
      label: entry.label,
      value: formatInstant(h, instant, format, {
        timeZone,
        isTimezoneShown: keys.size > 1 || timeZone !== undefined,
      }),
      direction: textDirection(h, format),
      zoneName: zoneName(h, instant, timeZone),
      isCopyable: entry.isCopyable === true,
    };
  });
};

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
  h: object,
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
    // Until the clock is read, the Gregorian date and time in UTC.
    const isPending = Option.isNone(diff) && countsFromNow(requested);
    return {
      format,
      label: undefined,
      text: formatInstant(
        h,
        instant,
        format,
        isPending
          ? { calendar: "gregory", timeZone: "UTC", isTimezoneShown: true }
          : {
              timeZone: resolveZone(props.timezoneID),
              isTimezoneShown: props.isTimezoneShown,
            },
      ),
    };
  }
  const text = formatRelative(
    h,
    instant,
    Option.getOrElse(now, () => instant),
    format === "relative" ? "long" : "narrow",
  );
  // The spoken name spells the zone out, in the reader's own zone.
  const date = formatInstant(h, instant, "full", { timeZoneName: "long" });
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
  /** The hover card with the full date, on a relative time or with `tooltipEntries`; `true` by default. */
  readonly hasTooltip?: boolean | undefined;
  /** The hover card's rows, in place of the full date; they open it on any format. */
  readonly tooltipEntries?: readonly TimestampTooltipEntry[] | undefined;
}

export const TimestampOmittedProps = {
  as: {
    rule: "react-runtime",
    reason: "A React router component drawn in place of the `<a>`.",
  },
} satisfies OmittedProps;

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const TimestampMessage = UiSchema.TaggedEnum({
  ReadClock: { now: Schema.DateTimeUtc },
  RequestedOpenCard: {},
  RequestedCloseCard: {},
  PressedCopy: { row: Schema.Number, value: Schema.String },
  ChangedCopyStatus: { row: Schema.Number, status: CopyStatus },
});

/**
 * The clock, read once it mounts when `readsClock`, and again on Astryx's
 * intervals while live; the kit's `PreviewCard` with `open` in the Model,
 * which grants each request; and the copy status of the card's last pressed
 * row.
 */
const HeldTimestamp = Html.component({
  name: "AstryxTimestamp",
  props: Schema.Struct({
    value: Schema.DateTimeUtc,
    format: TimestampFormat,
    autoThreshold: Schema.Number,
    isLive: Schema.Boolean,
    readsClock: Schema.Boolean,
  }),
  model: Schema.Struct({
    now: Schema.Option(Schema.DateTimeUtc),
    open: Schema.Boolean,
    copy: Schema.Struct({
      row: Schema.Number,
      status: CopyStatus,
      occasion: Schema.Number,
    }),
  }),
  message: TimestampMessage,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({
    now: Option.none(),
    open: false,
    copy: { row: 0, status: "idle" as const, occasion: 0 },
  }),
  update: {
    ReadClock: ($, { now }) => $.evolve({ now: () => Option.some(now) }),
    RequestedOpenCard: ($) => $.evolve({ open: true }),
    RequestedCloseCard: ($) => $.evolve({ open: false }),
    PressedCopy: ($, { row, value }) =>
      $.run(
        CopyCode.make({ code: value }).pipe(
          Command.map((status) =>
            TimestampMessage.ChangedCopyStatus({ row, status }),
          ),
        ),
      ),
    ChangedCopyStatus: ($, { row, status }) =>
      $.evolve({ copy: { row, status, occasion: $.model.copy.occasion + 1 } }),
  },
  subscriptions: ({ model, props }) => {
    if (!props.readsClock) return [];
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
  parts: (p, model) =>
    p.child(PreviewCard.PreviewCard, {
      props: {
        open: model.open,
        side: "top",
        sideOffset: 4,
        collisionPadding: layerGutter(p.reads.scope),
      },
      onEmit: {
        RequestedOpen: () => TimestampMessage.RequestedOpenCard(),
        RequestedClose: () => TimestampMessage.RequestedCloseCard(),
        Settled: () => undefined,
      },
      parts: (card) => ({
        card,
        now: model.now,
        copy: model.copy,
        copyButton: p.part("button", (b, row: number, value: string) =>
          b
            .attr("type", "button")
            .on("click", () => TimestampMessage.PressedCopy({ row, value })),
        ),
      }),
    }),
});

type HeldParts<M> = Parameters<
  Parameters<typeof HeldTimestamp<M>>[1]["view"]
>[0];

// Copied from Astryx 0.7.35 `Timestamp/TimestampHoverCard.tsx`: the English of
// its `@astryx.timestamp.*` messages.
const COPY_TOOLTIPS = {
  idle: "Copy",
  copied: "Copied",
  failed: "Failed to copy value to clipboard.",
} as const satisfies Record<typeof CopyStatus.Type, string>;

const COPY_GLYPHS = {
  idle: "copy",
  copied: "check",
  failed: "close",
} as const satisfies Record<typeof CopyStatus.Type, string>;

/** A row's copy button: Astryx's ghost `IconButton`, its tooltip short. */
const copyButton = <M>(
  h: Html.H<M>,
  held: HeldParts<M>,
  row: number,
  value: string,
) => {
  const status = held.copy.row === row ? held.copy.status : "idle";
  return Tooltip(h, {
    key: `copy-${String(row)}`,
    content: COPY_TOOLTIPS[status],
    view: (tooltip) =>
      withThemeProps(
        IconButton(h, {
          label: status === "idle" ? `Copy ${value}` : COPY_TOOLTIPS[status],
          icon: Icon(h, { icon: COPY_GLYPHS[status], size: "sm" }),
          variant: "ghost",
          size: "sm",
          element: held.copyButton(elementOf(h, "button"), row, value),
          tooltip: tooltip.trigger,
        }),
        "timestamp-copy-button",
        {},
      ),
  });
};

/**
 * The card's rows as Astryx's `<dl>` grid: a label column when some row has
 * a label, an action column when some row copies. A row without a label is
 * named by its zone, out of sight.
 */
const cardContent = <M>(
  h: Html.H<M>,
  held: HeldParts<M>,
  lines: readonly CardLine[],
) => {
  const hasLabels = lines.some(
    (line) => line.label !== undefined && line.label !== "",
  );
  const hasActions = lines.some((line) => line.isCopyable);
  return withStyleX(elementOf(h, "dl"), [
    cardStyles.dl,
    hasLabels
      ? hasActions
        ? cardStyles.labelValueAction
        : cardStyles.labelValue
      : hasActions
        ? cardStyles.valueAction
        : cardStyles.valueOnly,
  ]).children(
    ...lines.map((line, row) => {
      const value = h.span(line.value).attr("dir", line.direction);
      const hiddenName = VisuallyHidden(h).children(line.zoneName);
      return withStyleX(elementOf(h, "div"), cardStyles.row).children(
        hasLabels
          ? withStyleX(elementOf(h, "dt"), cardStyles.label).children(
              line.label !== undefined && line.label !== ""
                ? line.label
                : hiddenName,
            )
          : withStyleX(
              elementOf(h, "dt"),
              visuallyHiddenStyles.visuallyHidden,
            ).children(line.zoneName),
        withStyleX(elementOf(h, "dd"), [
          cardStyles.value,
          hasActions && cardStyles.valueCells,
        ]).children(
          ...(hasActions
            ? [
                h.span(value),
                withStyleX(elementOf(h, "span"), cardStyles.action).children(
                  ...(line.isCopyable
                    ? [copyButton(h, held, row, line.value)]
                    : []),
                ),
              ]
            : [value]),
        ),
      );
    }),
  );
};

/**
 * The `<time>` in Astryx's `Text`, in a link when `href` is set. With
 * `held`, while the shown text is relative or `tooltipEntries` has rows, the
 * link, else an `<a>` with no `href` around the time, is the card's trigger,
 * and the card follows the `Text`.
 */
const draw = <M>(
  h: Html.H<M>,
  instant: DateTime.Utc,
  props: TimestampProps,
  held: Option.Option<HeldParts<M>>,
) => {
  const now = Option.orElse(Option.fromNullishOr(props.now), () =>
    Option.flatMap(held, (parts) => parts.now),
  );
  const written = write(h, instant, props, now);
  const entries =
    props.tooltipEntries !== undefined && props.tooltipEntries.length > 0
      ? props.tooltipEntries
      : undefined;
  const card = Option.filter(
    held,
    () =>
      props.hasTooltip !== false &&
      (isRelative(written.format) || entries !== undefined),
  );
  const time = withStyleX(elementOf(h, "time"), styles.time)
    .attr("datetime", DateTime.formatIso(instant))
    .attr("aria-label", written.label)
    .attr("dir", textDirection(h, written.format))
    .children(written.text);
  const link =
    props.href === undefined
      ? undefined
      : withStyleX(elementOf(h, "a"), [
          focusOutlineStyles.focusVisible,
          styles.link,
        ])
          .attr("href", props.href)
          .attr("target", props.target)
          .attr("rel", relFor(props.target, props.rel));
  const trigger = Option.match(card, {
    onNone: () => link,
    onSome: ({ card: previewCard }) =>
      previewCard.trigger({
        element: link ?? elementOf(h, "a").attr("tabindex", "0"),
      }),
  });
  const text = withThemeProps(
    Text(h, {
      type: props.type ?? "supporting",
      size: props.size,
      color: props.color ?? "secondary",
      weight: props.weight,
    }),
    "timestamp",
    { format: written.format },
  ).children(trigger === undefined ? time : trigger.children(time));
  return Option.match(card, {
    onNone: () => text,
    onSome: (parts) =>
      withStyleX(elementOf(h, "span"), styles.wrapperContents).children(
        text,
        Announcement(h, {
          message:
            parts.copy.status === "idle"
              ? undefined
              : COPY_TOOLTIPS[parts.copy.status],
          occasion: parts.copy.occasion,
        }),
        hoverCardSurface(
          h,
          parts.card,
          cardContent(
            h,
            parts,
            cardLines(h, instant, entries, props.timezoneID),
          ),
        ),
      ),
  });
};

/**
 * An instant as text, in Astryx's `supporting` type and `secondary` color.
 * Draws nothing for a `value` that is no instant, as Astryx does.
 */
export const Timestamp = <M>(
  h: Html.H<M>,
  props: TimestampProps & {
    /** Names a timestamp that reads the clock or has a hover card under its parent. */
    readonly key?: string | undefined;
  },
) =>
  Option.match(parseValue(props.value), {
    onNone: () => null,
    onSome: (instant) => {
      const format = props.format ?? "auto";
      const readsClock = props.now === undefined && countsFromNow(format);
      const hasCard =
        props.hasTooltip !== false &&
        (countsFromNow(format) ||
          (props.tooltipEntries !== undefined &&
            props.tooltipEntries.length > 0));
      return readsClock || hasCard
        ? HeldTimestamp(h, {
            key: props.key,
            props: {
              value: instant,
              format,
              autoThreshold: props.autoThreshold ?? DEFAULT_AUTO_THRESHOLD,
              isLive: props.isLive === true,
              readsClock,
            },
            view: (held) => draw(h, instant, props, Option.some(held)),
          })
        : draw(h, instant, props, Option.none());
    },
  });
