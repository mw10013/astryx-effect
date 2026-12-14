import {
  colorStyles,
  sizeByTypeStyles,
  sizeStyles,
  weightStyles,
} from "@astryxdesign/core/Text/text.stylex";
import * as DateTime from "effect/DateTime";

import type {
  TimestampFormat,
  TimestampProps,
} from "#astryx-effect/Timestamp.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { STATES, vstack, W } from "#parity/shared/cases.ts";

/** Astryx's `value`, a string or a number, and no `now`, which Astryx lacks. */
type TimestampSpec = Omit<TimestampProps, "value" | "now"> & {
  readonly value: string | number;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Timestamp: {
      readonly props: TimestampSpec;
      readonly children: readonly [];
    };
  }
}

const keys = <K extends string>(record: Readonly<Record<K, unknown>>) =>
  Object.keys(record) as K[];

const VALUE = "2026-02-19T17:00:00Z";

/** An instant `hours` before each page loads, so both count the same phrase. */
const hoursAgo = (hours: number) =>
  DateTime.toEpochMillis(DateTime.nowUnsafe()) - hours * 3_600_000;

const timestamp = (props: Partial<TimestampSpec> = {}): Node => ({
  component: "Timestamp",
  props: { value: VALUE, format: "date", ...props },
  children: [],
});

/**
 * A linked timestamp whose card holds `tooltipEntries`, with room above it
 * for the card. The script focuses a control by its role, so the card opens
 * from keyboard focus on the link; a time with no link has no role.
 */
const withCard = (entries: TimestampSpec["tooltipEntries"]): Node =>
  vstack(
    { height: 240, vAlign: "end", hAlign: "center", padding: 2 },
    timestamp({ href: "#comment-1", tooltipEntries: entries }),
  );

const OPEN = {
  pseudo: "focus-visible",
  target: "Feb 19, 2026",
  opensPopover: true,
} as const satisfies CaseState;

/** Room for the widest card, its rows on one line each. */
const CARD_WIDTH = 560;

const UTC_ROW = "February 19, 2026 at 5:00:00 PM UTC";

const ZONES = [
  { timezoneID: "UTC", label: "UTC", isCopyable: true },
  { timezoneID: "America/New_York", label: "New York" },
  { format: "unix_seconds", label: "Unix", isCopyable: true },
] as const;

const ABSOLUTE: readonly TimestampFormat[] = [
  "date",
  "date_long",
  "date_weekday",
  "date_time",
  "time",
  "system_date",
  "system_date_time",
  "system_time",
  "unix_seconds",
];

export const cases: readonly Case[] = [
  ...ABSOLUTE.map((format) => ({
    id: `timestamp-format-${format}`,
    width: W,
    node: timestamp({ format }),
  })),
  ...(["relative", "relative_short"] as const).map((format) => ({
    id: `timestamp-format-${format}`,
    width: W,
    node: timestamp({ format, value: hoursAgo(2) }),
  })),
  {
    id: "timestamp-format-auto-recent",
    width: W,
    node: timestamp({ format: "auto", value: hoursAgo(72) }),
  },
  {
    id: "timestamp-format-auto-old",
    width: W,
    node: timestamp({ format: "auto", timezoneID: "UTC" }),
  },
  ...keys(sizeByTypeStyles).map((type) => ({
    id: `timestamp-type-${type}`,
    width: W,
    node: timestamp({ type }),
  })),
  ...keys(colorStyles).map((color) => ({
    id: `timestamp-color-${color}`,
    width: W,
    node: timestamp({ color }),
  })),
  ...keys(sizeStyles).map((size) => ({
    id: `timestamp-size-${size}`,
    width: W,
    node: timestamp({ size }),
  })),
  ...keys(weightStyles).map((weight) => ({
    id: `timestamp-weight-${weight}`,
    width: W,
    node: timestamp({ weight }),
  })),
  ...(["date_time", "time"] as const).map((format) => ({
    id: `timestamp-timezone-shown-${format}`,
    width: W,
    node: timestamp({
      format,
      timezoneID: "America/New_York",
      isTimezoneShown: true,
    }),
  })),
  {
    id: "timestamp-timezone-system",
    width: W,
    node: timestamp({ format: "system_date_time", timezoneID: "Asia/Tokyo" }),
  },
  {
    id: "timestamp-href",
    width: W,
    node: timestamp({ href: "#comment-1" }),
  },
  ...STATES.map((state) => ({
    id: `timestamp-href-${state}`,
    width: W,
    node: timestamp({ href: "#comment-1" }),
    state: { pseudo: state, target: "Feb 19, 2026" },
  })),
  {
    id: "timestamp-card-copyable",
    width: CARD_WIDTH,
    node: withCard([{ timezoneID: "UTC", isCopyable: true }]),
    state: OPEN,
  },
  {
    id: "timestamp-card-read-only",
    width: CARD_WIDTH,
    node: withCard([{ timezoneID: "UTC" }]),
    state: OPEN,
  },
  {
    id: "timestamp-card-zones",
    width: CARD_WIDTH,
    node: withCard(ZONES),
    state: OPEN,
  },
  {
    id: "timestamp-card-copy-focus",
    width: CARD_WIDTH,
    node: withCard([{ timezoneID: "UTC", isCopyable: true }]),
    state: { ...OPEN, focusInside: `Copy ${UTC_ROW}` },
    expectedDiff: {
      reason:
        "The kit sets the copy button's tooltip's `left` and `top` on whole device pixels; Astryx leaves it at the fraction of a pixel it computes, so the tooltip's text sits up to half a pixel apart",
    },
  },
];
