// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TimeInput`, its typed field for a fine pointer ported from
 * Astryx 0.7.23 `TimeInput/TimeInput.tsx` and drawn on the kit's
 * `TimeField`: the clock glyph and the typed time in Astryx's input box. The
 * field around it, its label, description and message box, is `field.ts`'s.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's,
 * as `effect/ui/kit/TimeField` and `effect/ui/kit/Field` document them: the
 * value, `hourCycle`, `seconds`, `disabled`, `readOnly`, `name`, `required`
 * and `invalid`, with `now`, the time ArrowUp and ArrowDown step from while
 * the field is empty. The caller holds the value and handles `Committed`,
 * for a typed time, a step and the clear button.
 *
 * ArrowUp and ArrowDown step the typed time, or else the value, by `increment`
 * minutes, wrapping at midnight, and refuse a step past `min` or `max`, as
 * Astryx's do. A typed time outside them, or text that reads as no time,
 * changes no value: Enter or blur keeps it and shows the field as invalid with
 * Astryx's message, in place of `status` and `error`, until the next edit. When
 * the app's `min` and `max` come to allow a refused time, it stays without its
 * error, and the next Enter in the box, or leaving it, commits it.
 *
 * `isLoading` only draws a spinner: the field stays editable and submits, as
 * Astryx's does.
 *
 * In a form, Enter commits a typed time and submits it, as Astryx's. Enter on
 * refused text never submits, where Astryx's does, and neither does Enter with
 * a modifier key on typed text, which the kit doesn't commit. While the field
 * shows refused text, the browser submits no form with it, and a form with
 * `novalidate`, such as the kit's `Form`, posts the refused text from a submit
 * button, as `DateInput`'s, while the app holds the last value the field took.
 * An app holds that submit while `onEntryErrorChange` last gave an error.
 * While `disabled` or `readOnly`, it shows its value, as `DateInput`'s.
 *
 * Left out: the bottom sheet and the native picker under a finger;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
 */

import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  boxAttrs,
  boxState,
  clearButton,
  fieldEnd,
  focusOnClear,
  isLocked,
  type Refusal,
  refusedAttrs,
  SettleText,
  shownMessage,
  tabbableWithText,
  TypedText,
  typedText,
} from "./DateInput.ts";
import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
  resolveOptionality,
  statusBorderStyles,
  statusHoverShadowStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { hasSameLimits, reportEntryError } from "./reportEntryError.ts";
import { Spinner } from "./Spinner.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type TimeInputSize = "sm" | "md" | "lg";
export type TimeInputStatusType = FieldStatusType;
export type TimeInputLookStatusType = FieldLookStatusType;
export type TimeInputStatusVariant = FieldStatusVariant;

const { TimeOfDay } = KitTimeField;
type TimeOfDay = KitTimeField.TimeOfDay;

// Copied from Astryx 0.7.23 `TimeInput/TimeInput.tsx`; its `input` is
// `TextInput.ts`'s.
const styles = stylex.create({
  icon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  minWidth: {
    minWidth: 120,
  },
});

const { locale: _locale, ...timeFields } = KitTimeField.TimeFieldProps.fields;

/** The kit's `TimeFieldProps` without `locale`, and `now`. */
export const TimeInputProps = Schema.Struct({
  ...timeFields,
  now: Schema.optional(TimeOfDay),
});
export type TimeInputProps = typeof TimeInputProps.Type;

/** What the field emits: the kit's `Committed`, a null time when cleared. */
export const TimeInputEvents = UiSchema.TaggedEnum({
  Committed: { time: Schema.NullOr(TimeOfDay) },
});

/**
 * Text a time box shows that isn't the app's value, and the time it names, if
 * any. `kind` says why:
 *
 * - `unreadable`: it names no time
 * - `empty`: a `DateTimeInput` with a value had its time emptied
 * - `missingDay`: the time of a `DateTimeInput` with no day
 * - `outOfRange`: a time before `min` or after `max`
 * - `uncommitted`: a time that was out of range until the app changed `min` or
 *   `max`. It shows no error, and the next Enter in the box, or leaving it,
 *   commits it
 */
export const TimeEntryError = Schema.Struct({
  kind: Schema.Literals([
    "unreadable",
    "empty",
    "missingDay",
    "outOfRange",
    "uncommitted",
  ]),
  text: Schema.String,
  time: Schema.NullOr(TimeOfDay),
});
export type TimeEntryError = typeof TimeEntryError.Type;

const HeldProps = Schema.Struct({
  ...TimeInputProps.fields,
  min: Schema.optional(TimeOfDay),
  max: Schema.optional(TimeOfDay),
  increment: Schema.optional(Schema.Number),
});
type HeldProps = typeof HeldProps.Type;

export interface TimeEntryProps extends HeldProps {
  readonly isLoading?: boolean | undefined;
  readonly day?: "held" | "missing" | undefined;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The times a step or a typed time may reach. */
export interface TimeBounds {
  readonly min?: TimeOfDay | undefined;
  readonly max?: TimeOfDay | undefined;
}

/** Astryx's `isTimeInRange`; equal-length spellings compare as times. */
export const isTimeInRange = (time: TimeOfDay, bounds: TimeBounds) =>
  (bounds.min === undefined || time >= bounds.min) &&
  (bounds.max === undefined || time <= bounds.max);

/**
 * Astryx's arrow step, its `adjustTime`: `increment` whole minutes, wrapping
 * at midnight, refused past `min` or `max`.
 */
const stepTime = (
  from: TimeOfDay,
  up: boolean,
  options: TimeBounds & {
    readonly increment?: number | undefined;
    readonly seconds?: boolean | undefined;
  },
): TimeOfDay | undefined => {
  const increment = options.increment ?? 1;
  if (!Number.isInteger(increment)) return undefined;
  const { hour, minute, second } = KitTimeField.timeOfDayParts(from);
  const day = 24 * 60;
  const total =
    (((hour * 60 + minute + (up ? increment : -increment)) % day) + day) % day;
  const seconds =
    options.seconds === true && second !== 0 ? `:${pad(second)}` : "";
  const time = TimeOfDay.make(
    `${pad(Math.floor(total / 60))}:${pad(total % 60)}${seconds}`,
  );
  return isTimeInRange(time, options) ? time : undefined;
};

/** Whether a key steps the time up, down, or not at all. */
const stepKey = (key: Html.KeyPayload): boolean | undefined =>
  key.composing || key.alt || key.ctrl || key.meta
    ? undefined
    : key.key === "ArrowUp"
      ? true
      : key.key === "ArrowDown"
        ? false
        : undefined;

/** Astryx's hint in an empty time field with focus, for the kit's pattern. */
export const timeHint = (pattern: string) =>
  pattern.includes("a") ? "e.g., 2:30 PM" : "e.g., 14:30";

const TimeEditsMessage = UiSchema.TaggedEnum({
  EditedText: {},
});
const TimeEditsEvents = UiSchema.TaggedEnum({
  Edited: {},
});

/**
 * Tells of each edit of the time input before the kit's `TimeField` renders
 * it: an element's handlers run from the deepest component out, so it goes
 * inside the `TimeField`. Its part is `edits`, for the input.
 */
const TimeEdits = Html.component({
  name: "AstryxTimeEdits",
  model: Schema.Struct({}),
  message: TimeEditsMessage,
  events: TimeEditsEvents,
  restore: false,
}).make({
  init: () => ({}),
  update: {
    EditedText: ($) => $.emit(TimeEditsEvents.Edited()),
  },
  parts: (p) => ({
    edits: p.part("input", (b) =>
      b.on("input", () => TimeEditsMessage.EditedText()),
    ),
  }),
});

/**
 * The kit's `TimeField` keeps typed text until blur, or an Enter it can read,
 * and takes no request to drop it. `inKit` is text it may still hold: the port
 * hides it and ignores its commit, until the next edit or blur.
 */
const TimeText = UiSchema.TaggedEnum({
  Stored: {},
  Typed: TypedText.fields,
  Dropped: { inKit: Schema.String },
  Refused: {
    text: Schema.String,
    time: Schema.NullOr(TimeOfDay),
    inKit: Schema.NullOr(Schema.String),
  },
});
type TimeText = typeof TimeText.Type;

export const TimeEntry = Schema.Struct({
  isFocused: Schema.Boolean,
  text: TimeText,
});
type TimeEntry = typeof TimeEntry.Type;

export const emptyTimeEntry: TimeEntry = {
  isFocused: false,
  text: TimeText.Stored(),
};

export const timeEntryMessages = {
  FocusedTimeEntry: {},
  EditedTimeEntry: {},
  TypedTimeEntry: TypedText.fields,
  SteppedTimeEntry: { up: Schema.Boolean, text: Schema.String },
  HeldEnterTimeEntry: {},
  EnteredTimeEntry: {},
  CommittedTimeEntry: { time: Schema.NullOr(TimeOfDay) },
  BlurredTimeEntry: { isPending: Schema.Boolean },
};
const TimeEntryMessage = UiSchema.TaggedEnum(timeEntryMessages);
export type TimeEntryMessage = typeof TimeEntryMessage.Type;

/** One handler for each of `timeEntryMessages`, for a component's `update`. */
export const timeEntryUpdate = <H>(handler: H) => ({
  FocusedTimeEntry: handler,
  EditedTimeEntry: handler,
  TypedTimeEntry: handler,
  SteppedTimeEntry: handler,
  HeldEnterTimeEntry: handler,
  EnteredTimeEntry: handler,
  CommittedTimeEntry: handler,
  BlurredTimeEntry: handler,
});

const hiddenText = (text: TimeText) =>
  text._tag === "Dropped" || text._tag === "Refused"
    ? (text.inKit ?? undefined)
    : undefined;

const unhidden = (text: TimeText): TimeText =>
  text._tag === "Dropped" ? TimeText.Stored() : text;

export const withoutRefusal = (entry: TimeEntry): TimeEntry =>
  entry.text._tag === "Refused"
    ? {
        ...entry,
        text:
          entry.text.inKit === null
            ? TimeText.Stored()
            : TimeText.Dropped({ inKit: entry.text.inKit }),
      }
    : entry;

const TIME_MESSAGES: Record<TimeEntryError["kind"], string> = {
  unreadable: "Invalid time",
  empty: "Enter a time",
  missingDay: "Enter a date",
  outOfRange: "Invalid time",
  uncommitted: "Press Enter to set this time",
};

const kindOf = (
  { text, time }: Pick<TimeEntryError, "text" | "time">,
  props: TimeEntryProps,
): TimeEntryError["kind"] => {
  if (time === null) return text.trim() === "" ? "empty" : "unreadable";
  if (props.day === "missing") return "missingDay";
  return isTimeInRange(time, props) ? "uncommitted" : "outOfRange";
};

export const refusedTimeEntry = (
  { text: entry }: TimeEntry,
  props: TimeEntryProps,
): Refusal<TimeEntryError> | undefined => {
  if (entry._tag !== "Refused" || isLocked(props)) return undefined;
  const { text, time } = entry;
  const kind = kindOf(entry, props);
  return { error: { kind, text, time }, message: TIME_MESSAGES[kind] };
};

type TimeFormat = Pick<TimeInputProps, "hourCycle" | "seconds">;
interface TimeFieldText {
  readonly value: TimeOfDay | null;
  readonly inputValue: string;
}

const formattedTime = (value: TimeOfDay | null, format: TimeFormat) =>
  value === null
    ? ""
    : KitTimeField.formatTimeOfDay(value, {
        locale: LOCALE,
        hourCycle: format.hourCycle,
        seconds: format.seconds,
      });

const shownText = (
  field: TimeFieldText,
  entry: TimeEntry,
  refused: Refusal<TimeEntryError> | undefined,
  props: TimeEntryProps,
) => {
  const formatted = formattedTime(field.value, props);
  if (props.readOnly === true) return formatted;
  return field.inputValue === formatted ||
    field.inputValue === hiddenText(entry.text)
    ? (refused?.error.text ?? formatted)
    : field.inputValue;
};

const TYPED_TIME =
  /^(?<h>\d{1,2}):(?<m>\d{2})(?::(?<s>\d{2}))?\s*(?<period>am|pm)?$/iu;

const SPACED_COLON = /\s+:\s*|:\s+/u;

/**
 * The time the kit's `TimeField` reads from typed text, whose parser it
 * doesn't export. Text only the kit reads costs a second Enter.
 */
const readTime = (text: string, format: TimeFormat): TimeOfDay | undefined => {
  const { h, m, s, period } =
    TYPED_TIME.exec(text.trim().split(SPACED_COLON).join(":"))?.groups ?? {};
  const hasSeconds = format.seconds === true;
  if (h === undefined || (s !== undefined && !hasSeconds)) return undefined;
  if (period === undefined) {
    if (format.hourCycle !== "h23" && SPACED_COLON.test(text)) return undefined;
  } else {
    const isTwelveHour = Number(h) >= 1 && Number(h) <= 12;
    if (
      format.hourCycle === "h23" ||
      !isTwelveHour ||
      hasSeconds !== (s !== undefined)
    ) {
      return undefined;
    }
  }
  const hour =
    period === undefined
      ? Number(h)
      : (Number(h) % 12) + (period.toLowerCase() === "am" ? 0 : 12);
  const time = `${pad(hour)}:${m}${s === undefined || s === "00" ? "" : `:${s}`}`;
  return Schema.is(TimeOfDay)(time) ? time : undefined;
};

const unreadable = (text: TimeText, format: TimeFormat): TimeText | undefined =>
  text._tag !== "Typed" ||
  text.text.trim() === "" ||
  readTime(text.text, format) !== undefined
    ? undefined
    : TimeText.Refused({ text: text.text, time: null, inKit: text.text });

const unstoredTimeInRange = (
  text: string,
  props: TimeEntryProps,
): TimeOfDay | undefined => {
  if (text === formattedTime(props.value, props)) return undefined;
  const time = readTime(text, props);
  return time !== undefined && isTimeInRange(time, props) ? time : undefined;
};

export const nextTimeEntry = (
  entry: TimeEntry,
  message: TimeEntryMessage,
  props: TimeEntryProps,
): {
  readonly entry: TimeEntry;
  readonly committed?: { readonly time: TimeOfDay | null };
} => {
  const holding = (text: TimeText) => ({ entry: { ...entry, text } });
  const { text } = entry;
  const settling = (time: TimeOfDay, typed: string, inKit: string | null) => {
    const refused = TimeText.Refused({ text: typed, time, inKit });
    const kind = kindOf(refused, props);
    if (kind === "missingDay") {
      return holding({ ...refused, text: formattedTime(time, props) });
    }
    if (kind === "outOfRange") return holding(refused);
    return {
      entry: withoutRefusal({ ...entry, text: refused }),
      committed: { time },
    };
  };
  const uncommitted =
    text._tag === "Refused" &&
    text.time !== null &&
    refusedTimeEntry(entry, props)?.error.kind === "uncommitted"
      ? settling(text.time, text.text, text.inKit)
      : undefined;
  return TimeEntryMessage.match(message, {
    FocusedTimeEntry: () => ({ entry: { ...entry, isFocused: true } }),
    EditedTimeEntry: () => holding(unhidden(text)),
    TypedTimeEntry: ({ text: typed, beganWhileLoading }) =>
      holding(TimeText.Typed({ text: typed, beganWhileLoading })),
    SteppedTimeEntry: ({ up, text: inKit }) => {
      const typed =
        text._tag === "Refused"
          ? text.time !== null && isTimeInRange(text.time, props)
            ? text.time
            : undefined
          : inKit === hiddenText(text)
            ? undefined
            : unstoredTimeInRange(inKit, props);
      const time = stepTime(
        typed ??
          props.value ??
          props.now ??
          props.min ??
          TimeOfDay.make("00:00"),
        up,
        props,
      );
      return time === undefined ? { entry } : settling(time, "", inKit);
    },
    HeldEnterTimeEntry: () => holding(unreadable(text, props) ?? text),
    EnteredTimeEntry: () => uncommitted ?? { entry },
    CommittedTimeEntry: ({ time }) => {
      if (hiddenText(text) !== undefined) return holding(unhidden(text));
      const typed = text._tag === "Typed" ? text.text : "";
      if (time !== null) return settling(time, typed, null);
      return props.day === "held"
        ? holding(TimeText.Refused({ text: typed, time, inKit: typed }))
        : { ...holding(TimeText.Stored()), committed: { time } };
    },
    BlurredTimeEntry: ({ isPending }) => {
      if (uncommitted !== undefined) {
        return {
          ...uncommitted,
          entry: { isFocused: false, text: TimeText.Stored() },
        };
      }
      const refused =
        isPending && !isLocked(props) ? unreadable(text, props) : undefined;
      const left = text._tag === "Typed" ? TimeText.Stored() : unhidden(text);
      return { entry: { isFocused: false, text: refused ?? left } };
    },
  });
};

const isPlainEnter = (key: Html.KeyPayload) =>
  key.key === "Enter" &&
  !(key.composing || key.shift || key.ctrl || key.alt || key.meta);

/**
 * Whether Enter must not submit a form: the field is loading, or the time input
 * shows a refused time, or typed text that Enter won't commit, as with a
 * modifier key held. The kit commits on the same key, so its answer comes too
 * late to hold the form back.
 */
const holdsEnter = (
  { key, composing, shift, ctrl, alt, meta }: Html.KeyPayload,
  text: string,
  refused: Refusal<TimeEntryError> | undefined,
  props: TimeEntryProps,
) => {
  if (key !== "Enter" || composing) return false;
  if (props.isLoading === true) return true;
  if (refused !== undefined && refused.error.kind !== "uncommitted")
    return true;
  if (text === formattedTime(props.value, props)) return false;
  if (shift || ctrl || alt || meta) return true;
  if (text.trim() === "") return props.day === "held";
  const time = readTime(text, props);
  return (
    time === undefined || !isTimeInRange(time, props) || props.day === "missing"
  );
};

type KitTimeFieldParts = Parameters<
  NonNullable<Parameters<typeof KitTimeField.TimeField<never>>[1]["view"]>
>[0];

interface TimeEntryParts extends KitTimeFieldParts {
  readonly isFocused: boolean;
  readonly refused: ReturnType<typeof refusedTimeEntry>;
  readonly edits: View.Part<"input", []>;
}

export const timeEntryParts = <M, P, R>(
  p: Component.PartsHelper<M | TimeEntryMessage, P, Html.Elements>,
  {
    entry,
    props,
    parts,
  }: {
    readonly entry: TimeEntry;
    readonly props: TimeEntryProps;
    readonly parts: (time: TimeEntryParts) => R;
  },
) => {
  const refused = refusedTimeEntry(entry, props);
  return p.child(KitTimeField.TimeField, {
    props: {
      ...Struct.pick(props, [
        "value",
        "hourCycle",
        "seconds",
        "form",
        "disabled",
        "readOnly",
        "required",
      ]),
      name: refused === undefined ? props.name : undefined,
      locale: LOCALE,
    },
    onEmit: {
      Committed: ({ time }) => TimeEntryMessage.CommittedTimeEntry({ time }),
    },
    parts: (field) => {
      const inputValue = shownText(field, entry, refused, props);
      const typed =
        entry.text._tag === "Typed" && entry.text.text === field.inputValue
          ? entry.text
          : null;
      const box = boxState(props, { isRefused: refused !== undefined, typed });
      return p.child(TimeEdits, {
        onEmit: { Edited: () => TimeEntryMessage.EditedTimeEntry() },
        parts: ({ edits }) =>
          parts({
            ...field,
            inputValue,
            isFocused: entry.isFocused,
            refused,
            // Its own handler, as the browser must still submit on this Enter.
            edits: p.part(edits, (b) =>
              b.on("keydown", (key) =>
                refused?.error.kind === "uncommitted" && isPlainEnter(key)
                  ? TimeEntryMessage.EnteredTimeEntry()
                  : undefined,
              ),
            ),
            input: p.part(field.input, (b) =>
              b
                .value(inputValue)
                .attrs(
                  refused === undefined
                    ? boxAttrs(box)
                    : refusedAttrs(refused, props.name),
                )
                .on("input", ({ value }) =>
                  TimeEntryMessage.TypedTimeEntry(
                    typedText(value, typed, props.isLoading),
                  ),
                )
                .on("focus", () => TimeEntryMessage.FocusedTimeEntry())
                .on("blur", () =>
                  TimeEntryMessage.BlurredTimeEntry({
                    isPending: typed !== null,
                  }),
                )
                .on(
                  "keydown",
                  (key) => {
                    if (box === "locked") return undefined;
                    const up = stepKey(key);
                    if (up !== undefined && box === "editable") {
                      return TimeEntryMessage.SteppedTimeEntry({
                        up,
                        text: field.inputValue,
                      });
                    }
                    return holdsEnter(key, inputValue, refused, props)
                      ? TimeEntryMessage.HeldEnterTimeEntry()
                      : undefined;
                  },
                  { preventDefault: true },
                ),
            ),
          }),
      });
    },
  });
};

const TimeInputMessage = UiSchema.TaggedEnum({
  ...timeEntryMessages,
  ReplacedValueTimeInput: {},
  PressedClearTimeInput: {},
  ClickedClearTimeInput: {},
  ClearedTimeInput: {},
  ChangedLimitsTimeInput: {},
  DrewPropsTimeInput: {},
});

const HeldTimeInputEvents = UiSchema.TaggedEnum({
  Committed: { time: Schema.NullOr(TimeOfDay) },
  ChangedEntryError: { error: Schema.NullOr(TimeEntryError) },
});

const TimeBox = Html.ref("AstryxTimeInput", "input");

const HeldModel = Schema.Struct({
  entry: TimeEntry,
  reportedError: Schema.NullOr(TimeEntryError),
});

const reportError = reportEntryError<
  typeof HeldModel.Type,
  typeof TimeInputMessage.Type,
  typeof HeldTimeInputEvents.Type,
  HeldProps,
  TimeEntryError
>({
  errorOf: ({ entry }, props) => refusedTimeEntry(entry, props)?.error ?? null,
  changed: (error) => HeldTimeInputEvents.ChangedEntryError({ error }),
  drew: TimeInputMessage.DrewPropsTimeInput(),
});

const updateTime = (
  $: Component.Update<
    typeof HeldModel.Type,
    typeof TimeInputMessage.Type,
    typeof HeldTimeInputEvents.Type,
    HeldProps
  >,
  message: TimeEntryMessage,
) => {
  const { entry, committed } = nextTimeEntry($.model.entry, message, $.props);
  const next = $.evolve({ entry: () => entry });
  return reportError.now(
    committed === undefined || committed.time === $.props.value
      ? next
      : next.emit(HeldTimeInputEvents.Committed(committed)),
    $.props,
  );
};

const HeldTimeInput = Html.component({
  name: "AstryxTimeInput",
  props: HeldProps,
  model: HeldModel,
  message: TimeInputMessage,
  events: HeldTimeInputEvents,
  restore: false,
}).make({
  init: () => ({ entry: emptyTimeEntry, reportedError: null }),
  update: {
    ...timeEntryUpdate(updateTime),
    ReplacedValueTimeInput: ($) =>
      reportError.afterDraw($.evolve({ entry: withoutRefusal }), $.props),
    PressedClearTimeInput: ($) => $.model,
    ClickedClearTimeInput: ($) =>
      $.run(
        SettleText.make().pipe(Command.as(TimeInputMessage.ClearedTimeInput())),
      ),
    ClearedTimeInput: ($) =>
      reportError.now(
        $.evolve({ entry: withoutRefusal })
          .emit(HeldTimeInputEvents.Committed({ time: null }))
          .run(focusOnClear(TimeBox)),
        $.props,
      ),
    ChangedLimitsTimeInput: ($) => reportError.afterDraw($, $.props),
    DrewPropsTimeInput: ($) => reportError.now($, $.props),
  },
  onPropsChange: (props, previous) =>
    props.value === previous.value
      ? hasSameLimits(props, previous)
        ? undefined
        : TimeInputMessage.ChangedLimitsTimeInput()
      : TimeInputMessage.ReplacedValueTimeInput(),
  parts: (p, model) =>
    timeEntryParts(p, {
      entry: model.entry,
      props: p.props,
      parts: (time) => ({
        ...time,
        input: p.part(time.input, (b) => b.ref(TimeBox)),
        clear: p.part("button", (b) =>
          b
            .attrs(tabbableWithText(time.inputValue))
            .on("mousedown", () => TimeInputMessage.PressedClearTimeInput(), {
              preventDefault: true,
            })
            .on("click", () => TimeInputMessage.ClickedClearTimeInput()),
        ),
      }),
    }),
});

/** Astryx's props that the field takes, with its names and values. */
export interface TimeInputLookProps<M = never> extends FieldLookProps {
  /** `md` by default. */
  readonly size?: TimeInputSize | undefined;
  /** The input's text while it is empty; "Select a time" by default. */
  readonly placeholder?: string | undefined;
  /** The button that clears a value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which stays editable, as Astryx's does. */
  readonly isLoading?: boolean | undefined;
  /** The earliest time a step or a typed time may reach. */
  readonly min?: TimeOfDay | undefined;
  /** The latest time a step or a typed time may reach. */
  readonly max?: TimeOfDay | undefined;
  /** The minutes ArrowUp adds and ArrowDown takes away; 1 by default. */
  readonly increment?: number | undefined;
  /**
   * The message for each change of the refused text the field shows, with null
   * once there is none. While it isn't null, the app's value isn't what the
   * user sees, so an app that submits from a form with `novalidate`, such as
   * the kit's `Form`, keeps it and holds the submit. An edit sends it at once,
   * and a change of `min`, `max`, `readOnly` or `disabled` once
   * the field has drawn it. A field that leaves the page sends nothing.
   */
  readonly onEntryErrorChange?:
    | ((error: TimeEntryError | null) => M | undefined)
    | undefined;
}

export interface TimeInputOptions<M> extends TimeInputLookProps<M> {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `locale` aside, `now`, and `Field`'s `invalid`. */
  readonly props: TimeInputProps & { readonly invalid?: boolean | undefined };
  /** `Committed`: the time, or null when cleared. */
  readonly onEmit?: View.Child.Options<
    TimeInputProps,
    typeof TimeInputEvents.Type,
    M
  >["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const TimeInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Committed`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  hasSeconds: { rule: "kit-owns-it", reason: "The kit's `props.seconds`." },
  hourFormat: {
    rule: "kit-owns-it",
    reason: "The kit's `props.hourCycle`, `h12` for `12h` and `h23` for `24h`.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason:
      "The kit's `TimeField` commits on Enter or blur, so an error shows then.",
  },
  presentation: {
    rule: "out-of-scope",
    reason:
      "The bottom sheet and the native picker under a finger; the typed field is the one presentation.",
  },
  nativePicker: {
    rule: "out-of-scope",
    reason: "Deprecated for `presentation`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  hasAutoFocus: {
    rule: "out-of-scope",
    reason:
      "Focus on mount, which no caller in the app asks for; the kit's `TimeField` takes no autofocus.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

/** Astryx's time box: the clock glyph, the typed time and what follows it. */
export const timeSegment = <M>(
  h: Html.H<M>,
  options: {
    readonly input: View.Input<M>;
    readonly trailing: readonly (View.Input<M> | false)[];
    readonly theme: {
      readonly segment: string;
      readonly clockIcon?: string | undefined;
      readonly props: Readonly<Record<string, string | undefined>>;
    };
    readonly xstyle: stylex.StyleXArray<unknown>;
  },
) => {
  const clock = Icon(h, { icon: "clock", size: "sm", color: "secondary" });
  return withStyleX(
    withThemeProps(
      elementOf(h, "div"),
      options.theme.segment,
      options.theme.props,
    ),
    options.xstyle,
  ).children(
    withStyleX(elementOf(h, "div"), styles.icon).children(
      options.theme.clockIcon === undefined
        ? clock
        : withThemeProps(clock, options.theme.clockIcon, {}),
    ),
    options.input,
    ...options.trailing,
  );
};

/**
 * A labelled time field with Astryx's look, over the kit's `TimeField`: the
 * label, the description when there is one, the bordered box with the clock
 * glyph and the typed time, and the message box. The field keeps whether
 * its input has focus, so a view that draws several gives each a `key`.
 */
export const TimeInput = <M>(h: Html.H<M>, options: TimeInputOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  const placeholder = options.placeholder ?? "Select a time";
  return HeldTimeInput(h, {
    key: options.key,
    props: {
      ...props,
      min: options.min,
      max: options.max,
      increment: options.increment,
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
    },
    onEmit: {
      Committed: (event) =>
        typeof options.onEmit === "function"
          ? options.onEmit(event)
          : options.onEmit?.Committed(event),
      ChangedEntryError: ({ error }) => options.onEntryErrorChange?.(error),
    },
    view: (time) => {
      const refusal = shownMessage(time.refused);
      const hint =
        time.isFocused && time.inputValue === "" && !time.disabled
          ? timeHint(time.pattern)
          : placeholder;
      return TextField(h, {
        id: "time-input",
        look: options,
        props: {
          disabled: props.disabled,
          invalid: refusal === undefined ? invalid : true,
        },
        error: refusal ?? options.error,
        inputGroup: group,
        control: ({
          control,
          status,
          isAttached,
          isDisabled,
          describedBy,
          name,
          boxXstyle,
        }) => {
          const input = time.input(time.edits(control(h.input)));
          const refusedInGroup = group !== undefined && refusal !== undefined;
          return [
            timeSegment(h, {
              theme: {
                segment: "time-input",
                props: {
                  size,
                  status,
                  disabled: isDisabled ? "disabled" : undefined,
                },
              },
              xstyle: [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.minWidth,
                inputRowSizeStyles[size],
                isDisabled && wrapperStyles.disabled,
                status !== undefined && statusBorderStyles[status],
                status !== undefined &&
                  !isDisabled &&
                  statusHoverShadowStyles[status],
                boxXstyle,
                options.controlXstyle,
              ],
              input: withStyleX(
                refusedInGroup ? input.attr("aria-invalid", "true") : input,
                [
                  textInputStyles.input,
                  isDisabled && textInputStyles.inputDisabled,
                ],
              )
                .attr("placeholder", hint)
                .attr("autocomplete", "off")
                .attr("aria-label", name)
                .attr("aria-busy", isLoading ? "true" : undefined)
                .attr("aria-describedby", describedBy),
              trailing: [
                isLoading &&
                  Spinner(h, { size: "sm" })
                    .key("spinner")
                    .attr("aria-hidden", "true"),
                options.hasClear === true &&
                  props.value !== null &&
                  props.readOnly !== true &&
                  !isDisabled &&
                  clearButton(
                    h,
                    `Clear ${options.label}`,
                    time.clear(elementOf(h, "button")),
                  ).key("clear"),
                ...fieldEnd(h, { isLoading: false, status, isAttached }),
              ],
            }),
            refusedInGroup &&
              withStyleX(
                elementOf(h, "span"),
                visuallyHiddenStyles.visuallyHidden,
              )
                .attr("role", "alert")
                .children(refusal),
          ];
        },
      });
    },
  });
};
