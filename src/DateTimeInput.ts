// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateTimeInput`, its pointer field ported from Astryx 0.7.23
 * `DateTimeInput/DateTimeInput.tsx`: a date box and a time box side by side,
 * which wrap when the row is narrow, under one label. The date box and its
 * calendar popover are `DateInput.ts`'s, over the kit's `DatePicker`; the
 * time box is `TimeInput.ts`'s, over the kit's `TimeField`. The field around
 * them is `field.ts`'s, its message always below the boxes, as Astryx's.
 *
 * The value is one `DateTime.Utc` whose UTC wall clock is the day and the
 * time, as the kit's `DatePicker` reads a day at UTC midnight. The caller
 * holds it and handles `Picked`, for a day typed or pressed, a time typed or
 * stepped, and the clear button, with null when cleared. A day takes the
 * value's time, else the time typed before it, else `now`; a time waits for
 * a day before it emits. `min` and `max` bound the days, and the times on
 * their days, as Astryx's do. ArrowUp and ArrowDown step the time by
 * `timeIncrement` minutes, as `TimeInput`'s.
 *
 * The date input is the kit's `DateField`, showing the locale's numeric
 * date. A typed day `min`, `max` or `dateConstraints` refuses, a typed time out
 * of range, or text that reads as neither, stays in its box, invalid, and holds
 * back a form that uses the browser's checks, as `DateInput`'s and
 * `TimeInput`'s. The day's message comes first. In a form with `novalidate` a
 * submit button still submits, while the app holds the last value the field
 * took, and with no `name` here, no refused text posts. While `disabled` or
 * `readOnly`, both boxes show the value, as `DateInput`'s.
 *
 * An emptied time box is refused too while there is a value, where Astryx's
 * brings the old time back. An emptied date box clears the whole value.
 *
 * While `isLoading`, both boxes take no edits, as `DateInput`'s.
 *
 * Left out: the preset-time list; the bottom sheet and the native pickers
 * under a finger; calendar systems other than Gregorian.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Equal from "effect/Equal";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitDatePicker from "effect/ui/kit/DatePicker";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

import {
  type CalendarLookProps,
  DateConstraints,
  refusalOf,
  singleState,
  unavailableDays,
} from "./Calendar.ts";
import {
  boxAttrs,
  boxState,
  clearButton,
  constraintsWhileLoading,
  DateEntry,
  datePopover,
  dateSegment,
  dateText,
  fieldEnd,
  focusOnClear,
  isLocked,
  isSameValue,
  monthOf,
  refusedAttrs,
  RefusedDate,
  refusedEntry,
  SettleMonth,
  SettleText,
  tabbableWithText,
  TypedText,
  typedText,
} from "./DateInput.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBorderStyles,
  statusHoverShadowStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import {
  holdsEnter,
  isTimeInRange,
  RefusedTime,
  refusedTimeEntry,
  stepKey,
  stepTime,
  type TimeBounds,
  TimeEdits,
  timeHint,
  timeSegment,
  timeText,
  unreadableTime,
  unstoredTimeInRange,
} from "./TimeInput.ts";

export type DateTimeInputSize = "sm" | "md" | "lg";

const { TimeOfDay } = KitTimeField;
type TimeOfDay = KitTimeField.TimeOfDay;

// Copied from Astryx 0.7.23 `DateTimeInput/DateTimeInput.tsx`.
const SEGMENT_BASIS = 196;
const styles = stylex.create({
  row: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-2"],
  },
  segment: {
    flex: 1,
    flexBasis: SEGMENT_BASIS,
    minWidth: 0,
  },
});

/** The kit's props for the day and the time, `now` and a time-bearing value. */
export const DateTimeInputProps = Schema.Struct({
  value: Schema.NullOr(Schema.DateTimeUtc),
  today: KitDatePicker.DatePickerProps.fields.today,
  min: Schema.optional(Schema.DateTimeUtc),
  max: Schema.optional(Schema.DateTimeUtc),
  firstDayOfWeek: KitDatePicker.DatePickerProps.fields.firstDayOfWeek,
  months: KitDatePicker.DatePickerProps.fields.months,
  disabled: Schema.optional(Schema.Boolean),
  readOnly: Schema.optional(Schema.Boolean),
  required: Schema.optional(Schema.Boolean),
  hourCycle: KitTimeField.TimeFieldProps.fields.hourCycle,
  seconds: KitTimeField.TimeFieldProps.fields.seconds,
  now: Schema.optional(TimeOfDay),
  increment: Schema.optional(Schema.Number),
});
export type DateTimeInputProps = typeof DateTimeInputProps.Type;

/** What the field emits: the day and time, or null when cleared. */
export const DateTimeInputEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.DateTimeUtc) },
});

const DateTimeInputMessage = UiSchema.TaggedEnum({
  PickedDateDateTimeInput: { date: Schema.NullOr(Schema.DateTimeUtc) },
  CommittedTimeDateTimeInput: { time: Schema.NullOr(TimeOfDay) },
  SteppedTimeDateTimeInput: { up: Schema.Boolean, text: Schema.String },
  EditedTimeDateTimeInput: {},
  TypedTimeDateTimeInput: { typed: TypedText },
  HeldEnterDateTimeInput: {},
  RequestedOpenDateTimeInput: {},
  SettledMonthDateTimeInput: {},
  RequestedCloseDateTimeInput: {},
  FocusedDayDateTimeInput: {},
  EditedDateDateTimeInput: {},
  RefusedDateDateTimeInput: RefusedDate.fields,
  ReplacedValueDateTimeInput: { isNewDay: Schema.Boolean },
  RequestedMonthDateTimeInput: { month: Schema.DateTimeUtc },
  FocusedTimeDateTimeInput: {},
  BlurredTimeDateTimeInput: { isPending: Schema.Boolean },
  PressedClearDateTimeInput: {},
  ClickedClearDateTimeInput: {},
  ClearedDateTimeInput: {},
});

const pad = (n: number) => String(n).padStart(2, "0");

/** The value's UTC wall-clock time, its seconds left off when zero. */
const timeOf = (value: DateTime.Utc): TimeOfDay => {
  const parts = DateTime.toPartsUtc(value);
  return TimeOfDay.make(
    `${pad(parts.hour)}:${pad(parts.minute)}${parts.second === 0 ? "" : `:${pad(parts.second)}`}`,
  );
};

const dayOf = (value: DateTime.Utc) => DateTime.removeTime(value);

const combine = (day: DateTime.Utc, time: TimeOfDay) => {
  const { hour, minute, second } = KitTimeField.timeOfDayParts(time);
  return DateTime.setPartsUtc(dayOf(day), {
    hour,
    minute,
    second,
    millisecond: 0,
  });
};

const sameDay = (a: DateTime.Utc, b: DateTime.Utc) =>
  DateTime.formatIsoDateUtc(a) === DateTime.formatIsoDateUtc(b);

/** The times `min` and `max` allow on `day`: theirs on their own days. */
const boundsOn = (
  day: DateTime.Utc | null,
  props: DateTimeInputProps,
): TimeBounds => ({
  min:
    day !== null && props.min !== undefined && sameDay(day, props.min)
      ? timeOf(props.min)
      : undefined,
  max:
    day !== null && props.max !== undefined && sameDay(day, props.max)
      ? timeOf(props.max)
      : undefined,
});

/** Astryx's `handleDateChange`: the time, clamped into its day's bounds. */
const timeForDay = (
  day: DateTime.Utc,
  time: TimeOfDay,
  props: DateTimeInputProps,
): TimeOfDay => {
  const { min, max } = boundsOn(day, props);
  return min !== undefined && time < min
    ? min
    : max !== undefined && time > max
      ? max
      : time;
};

/**
 * Where a typed or stepped time goes: onto the value's day, or held for a
 * day while there is none; nowhere outside its day's bounds.
 */
const committedTime = (props: DateTimeInputProps, time: TimeOfDay) => {
  const day = props.value === null ? null : dayOf(props.value);
  return isTimeInRange(time, boundsOn(day, props))
    ? day === null
      ? ({ pendingTime: time } as const)
      : combine(day, time)
    : undefined;
};

const pickerMonth = (props: DateTimeInputProps) =>
  monthOf({
    ...props,
    value: props.value === null ? null : dayOf(props.value),
  });

const DateBox = Html.ref("AstryxDateTimeInput", "input");

/**
 * The kit's `DatePicker` around its `TimeField`, with `open`, the month, a
 * time typed before a day, whether the time has focus, and the text a step
 * dropped and a refused time, as `TimeInput`'s does, in its Model. It grants
 * each request and passes the day and time on as `Picked`. Its parts are the
 * picker's, `time`, the time field's with its `input`'s arrows and focus,
 * `edits` from `TimeEdits` and `refused`, as `TimeInput`'s, `anchor`, the id the popover lines up with, `clear`, and
 * `entry`, `refused` and `opening`, as `DateInput`'s.
 */
const HeldDateTimeInput = Html.component({
  name: "AstryxDateTimeInput",
  props: Schema.Struct({
    ...DateTimeInputProps.fields,
    dateConstraints: Schema.optional(DateConstraints),
    isLoading: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    isOpening: Schema.Boolean,
    month: Schema.DateTimeUtc,
    pendingTime: Schema.NullOr(TimeOfDay),
    timeFocused: Schema.Boolean,
    dropped: Schema.NullOr(Schema.String),
    refused: Schema.NullOr(RefusedDate),
    typedTime: Schema.NullOr(TypedText),
    refusedTime: Schema.NullOr(RefusedTime),
    valueFromPickedDay: Schema.NullOr(Schema.DateTimeUtc),
  }),
  message: DateTimeInputMessage,
  events: DateTimeInputEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    isOpening: false,
    month: pickerMonth(props),
    pendingTime: null,
    timeFocused: false,
    dropped: null,
    refused: null,
    typedTime: null,
    refusedTime: null,
    valueFromPickedDay: null,
  }),
  update: {
    PickedDateDateTimeInput: ($, { date }) => {
      if (date === null) {
        return $.evolve({ pendingTime: null }).emit(
          DateTimeInputEvents.Picked({ value: null }),
        );
      }
      if (refusalOf($.props, $.props, date) !== undefined) return $.model;
      const time =
        ($.props.value === null ? null : timeOf($.props.value)) ??
        $.model.pendingTime ??
        $.props.now ??
        TimeOfDay.make("00:00");
      const value = combine(date, timeForDay(date, time, $.props));
      return $.evolve({
        pendingTime: null,
        refused: null,
        valueFromPickedDay: () => value,
      }).emit(DateTimeInputEvents.Picked({ value }));
    },
    EditedDateDateTimeInput: ($) =>
      $.model.refused === null ? $.model : $.evolve({ refused: null }),
    RefusedDateDateTimeInput: ($, { text, date }) =>
      $.evolve({ refused: () => ({ text, date }) }),
    ReplacedValueDateTimeInput: ($, { isNewDay }) => {
      const { valueFromPickedDay, refusedTime } = $.model;
      const isOwnDayPick =
        valueFromPickedDay !== null &&
        Equal.equals($.props.value, valueFromPickedDay);
      const isTimeUnreadable = refusedTime?.time === null;
      return $.evolve({
        valueFromPickedDay: null,
        ...(isNewDay && { refused: null }),
        ...(!(isOwnDayPick && isTimeUnreadable) && { refusedTime: null }),
      });
    },
    CommittedTimeDateTimeInput: ($, { time }) => {
      const text = $.model.typedTime?.text ?? "";
      const idle = { dropped: null, typedTime: null };
      const settled = $.evolve(idle);
      if ($.model.dropped !== null) return settled;
      if (time === null && $.props.value === null) {
        return $.evolve({ ...idle, pendingTime: null });
      }
      const next = time === null ? undefined : committedTime($.props, time);
      return next === undefined
        ? $.evolve({ ...idle, refusedTime: () => ({ text, time }) })
        : DateTime.isDateTime(next)
          ? settled.emit(DateTimeInputEvents.Picked({ value: next }))
          : $.evolve({ ...next, ...idle });
    },
    EditedTimeDateTimeInput: ($) =>
      $.model.dropped === null ? $.model : $.evolve({ dropped: null }),
    TypedTimeDateTimeInput: ($, { typed }) =>
      $.evolve({ typedTime: () => typed, refusedTime: null }),
    HeldEnterDateTimeInput: ($) => {
      const refusedTime = unreadableTime(
        $.model.typedTime?.text ?? null,
        $.props,
      );
      return refusedTime === undefined
        ? $.model
        : $.evolve({
            refusedTime: () => refusedTime,
            dropped: refusedTime.text,
            typedTime: null,
          });
    },
    SteppedTimeDateTimeInput: ($, { up, text }) => {
      const day = $.props.value === null ? null : dayOf($.props.value);
      const bounds = boundsOn(day, $.props);
      const held =
        $.props.value === null ? $.model.pendingTime : timeOf($.props.value);
      const typed =
        text === $.model.dropped
          ? undefined
          : unstoredTimeInRange(text, held, {
              hourCycle: $.props.hourCycle,
              seconds: $.props.seconds,
              ...bounds,
            });
      const time = stepTime(
        typed ?? held ?? $.props.now ?? bounds.min ?? TimeOfDay.make("00:00"),
        up,
        { ...bounds, increment: $.props.increment, seconds: $.props.seconds },
      );
      if (time === undefined) return $.model;
      const next = committedTime($.props, time);
      return next === undefined
        ? $.model
        : DateTime.isDateTime(next)
          ? $.evolve({
              dropped: text,
              typedTime: null,
              refusedTime: null,
            }).emit(DateTimeInputEvents.Picked({ value: next }))
          : $.evolve({
              ...next,
              dropped: text,
              typedTime: null,
              refusedTime: null,
            });
    },
    RequestedOpenDateTimeInput: ($) =>
      $.run(
        SettleMonth.make().pipe(
          Command.as(DateTimeInputMessage.SettledMonthDateTimeInput()),
        ),
      ),
    SettledMonthDateTimeInput: ($) =>
      $.props.disabled === true || $.props.isLoading === true
        ? $.model
        : $.evolve({
            open: true,
            isOpening: true,
            month: pickerMonth($.props),
          }),
    RequestedCloseDateTimeInput: ($) => $.evolve({ open: false }),
    FocusedDayDateTimeInput: ($) =>
      $.model.isOpening ? $.evolve({ isOpening: false }) : $.model,
    RequestedMonthDateTimeInput: ($, { month }) => $.evolve({ month }),
    FocusedTimeDateTimeInput: ($) => $.evolve({ timeFocused: true }),
    BlurredTimeDateTimeInput: ($, { isPending }) => {
      const refusedTime =
        isPending && !isLocked($.props)
          ? unreadableTime($.model.typedTime?.text ?? null, $.props)
          : undefined;
      return $.evolve({
        timeFocused: false,
        dropped: null,
        typedTime: null,
        ...(refusedTime !== undefined && { refusedTime: () => refusedTime }),
      });
    },
    PressedClearDateTimeInput: ($) => $.model,
    ClickedClearDateTimeInput: ($) =>
      $.run(
        SettleText.make().pipe(
          Command.as(DateTimeInputMessage.ClearedDateTimeInput()),
        ),
      ),
    ClearedDateTimeInput: ($) =>
      $.evolve({ pendingTime: null, refused: null, refusedTime: null })
        .emit(DateTimeInputEvents.Picked({ value: null }))
        .run(focusOnClear(DateBox)),
  },
  onPropsChange: (props, previous) =>
    Equal.equals(props.value, previous.value)
      ? undefined
      : DateTimeInputMessage.ReplacedValueDateTimeInput({
          isNewDay: !isSameValue(props.value, previous.value),
        }),
  parts: (p, model) => {
    const props = p.props;
    const refused = refusedEntry(props, model.refused);
    const anchor = p.id("anchor");
    const day = props.value === null ? null : dayOf(props.value);
    const bounds = boundsOn(day, props);
    const refusedTime = refusedTimeEntry(model.refusedTime, bounds, props);
    const { isLoading } = props;
    const shown = {
      value: day,
      today: props.today,
      min: props.min === undefined ? undefined : dayOf(props.min),
      max: props.max === undefined ? undefined : dayOf(props.max),
      firstDayOfWeek: props.firstDayOfWeek ?? 0,
      months: props.months,
      month: model.open ? model.month : pickerMonth(props),
    };
    return p.child(DateEntry, {
      props: {
        ...Struct.pick(props, [
          "min",
          "max",
          "disabled",
          "readOnly",
          "dateConstraints",
          "isLoading",
        ]),
        value: day,
        isRefused: refused !== undefined,
      },
      onEmit: {
        Edited: () => DateTimeInputMessage.EditedDateDateTimeInput(),
        Refused: ({ text, date }) =>
          DateTimeInputMessage.RefusedDateDateTimeInput({ text, date }),
      },
      parts: (entry) =>
        p.child(KitDatePicker.DatePicker, {
          props: {
            ...shown,
            unavailable: unavailableDays(shown, singleState(shown), {
              dateConstraints: constraintsWhileLoading(
                isLoading,
                props.dateConstraints,
              ),
            }),
            disabled: props.disabled,
            readOnly: props.readOnly,
            required: props.required,
            open: model.open,
            locale: LOCALE,
            collisionPadding: LAYER_GUTTER,
            anchor,
          },
          onEmit: {
            Picked: ({ date }) =>
              DateTimeInputMessage.PickedDateDateTimeInput({ date }),
            RequestedOpen: () =>
              DateTimeInputMessage.RequestedOpenDateTimeInput(),
            RequestedClose: () =>
              DateTimeInputMessage.RequestedCloseDateTimeInput(),
            RequestedMonth: ({ month }) =>
              DateTimeInputMessage.RequestedMonthDateTimeInput({ month }),
          },
          parts: (picker) =>
            p.child(KitTimeField.TimeField, {
              props: {
                value:
                  props.value === null
                    ? model.pendingTime
                    : timeOf(props.value),
                hourCycle: props.hourCycle,
                seconds: props.seconds,
                disabled: props.disabled,
                readOnly: props.readOnly,
                locale: LOCALE,
              },
              onEmit: {
                Committed: ({ time }) =>
                  DateTimeInputMessage.CommittedTimeDateTimeInput({ time }),
              },
              parts: (time) => {
                const inputValue = timeText(
                  time,
                  model.dropped,
                  refusedTime,
                  props,
                );
                const isTyped = time.inputValue === model.typedTime?.text;
                const typed = isTyped ? model.typedTime : null;
                const timeBox = boxState(props, {
                  isRefused: refusedTime !== undefined,
                  typed,
                });
                return p.child(TimeEdits, {
                  onEmit: {
                    Edited: () =>
                      DateTimeInputMessage.EditedTimeDateTimeInput(),
                  },
                  parts: ({ edits }) => ({
                    ...picker,
                    input: p.part(picker.input, (b) =>
                      b
                        .ref(DateBox)
                        .value(dateText(picker, entry.dropped, refused, props))
                        .attrs(
                          refused === undefined
                            ? boxAttrs(entry.box)
                            : refusedAttrs(refused),
                        ),
                    ),
                    entry,
                    refused,
                    timeFocused: model.timeFocused,
                    anchor,
                    opening: {
                      isOpening: model.isOpening,
                      grid: p.part("table", (b) =>
                        b.on("focusin", () =>
                          DateTimeInputMessage.FocusedDayDateTimeInput(),
                        ),
                      ),
                    },
                    time: {
                      ...time,
                      inputValue,
                      refused: refusedTime,
                      edits,
                      input: p.part(time.input, (b) =>
                        b
                          .value(inputValue)
                          .attrs(
                            refusedTime === undefined
                              ? boxAttrs(timeBox)
                              : {
                                  ...refusedAttrs(refusedTime),
                                  // The browser checks no `pattern` on an
                                  // empty input.
                                  required: "",
                                },
                          )
                          .on("input", ({ value }) =>
                            DateTimeInputMessage.TypedTimeDateTimeInput({
                              typed: typedText(value, typed, isLoading),
                            }),
                          )
                          .on("focus", () =>
                            DateTimeInputMessage.FocusedTimeDateTimeInput(),
                          )
                          .on("blur", () =>
                            DateTimeInputMessage.BlurredTimeDateTimeInput({
                              isPending: isTyped,
                            }),
                          )
                          .on(
                            "keydown",
                            (key) => {
                              if (timeBox === "locked") return undefined;
                              const up = stepKey(key);
                              if (up !== undefined && timeBox === "editable") {
                                return DateTimeInputMessage.SteppedTimeDateTimeInput(
                                  { up, text: time.inputValue },
                                );
                              }
                              return holdsEnter(key, time, inputValue, {
                                ...bounds,
                                hourCycle: props.hourCycle,
                                seconds: props.seconds,
                                isRefused:
                                  refusedTime !== undefined ||
                                  isLoading === true,
                                emptyClearsValue: props.value === null,
                              })
                                ? DateTimeInputMessage.HeldEnterDateTimeInput()
                                : undefined;
                            },
                            { preventDefault: true },
                          ),
                      ),
                    },
                    clear: p.part("button", (b) =>
                      b
                        .attrs(tabbableWithText(picker.inputValue))
                        .on(
                          "mousedown",
                          () =>
                            DateTimeInputMessage.PressedClearDateTimeInput(),
                          { preventDefault: true },
                        )
                        .on("click", () =>
                          DateTimeInputMessage.ClickedClearDateTimeInput(),
                        ),
                    ),
                  }),
                });
              },
            }),
        }),
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldDateTimeInput<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface DateTimeInputLookProps
  extends
    Omit<FieldLookProps, "statusVariant">,
    Pick<CalendarLookProps, "dateConstraints"> {
  /** `md` by default. */
  readonly size?: DateTimeInputSize | undefined;
  /** The date input's text while it is empty; "Select a date" by default. */
  readonly placeholder?: string | undefined;
  /** The time input's text while it is empty; "Select a time" by default. */
  readonly timePlaceholder?: string | undefined;
  /** The time input's name; the label and " time" by default. */
  readonly timeLabel?: string | undefined;
  /** The button that clears the value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which keeps focus and takes no edits. */
  readonly isLoading?: boolean | undefined;
  /** The minutes ArrowUp adds to the time and ArrowDown takes away; 1 by default. */
  readonly timeIncrement?: 1 | 5 | 10 | 15 | 30 | undefined;
}

export interface DateTimeInputOptions<M> extends DateTimeInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The day and time, the kit's props for each, and `Field`'s `invalid`. */
  readonly props: Omit<DateTimeInputProps, "increment"> & {
    readonly invalid?: boolean | undefined;
  };
  /** `Picked`: the day and time, or null when cleared. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const DateTimeInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "`props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The field's `Picked`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  min: { rule: "kit-owns-it", reason: "`props.min`." },
  max: { rule: "kit-owns-it", reason: "`props.max`." },
  hasSeconds: { rule: "kit-owns-it", reason: "The kit's `props.seconds`." },
  hourFormat: {
    rule: "kit-owns-it",
    reason: "The kit's `props.hourCycle`, `h12` for `12h` and `h23` for `24h`.",
  },
  numberOfMonths: { rule: "kit-owns-it", reason: "The kit's `props.months`." },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.firstDayOfWeek`, Sunday unless it says otherwise.",
  },
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason: "The field words refused text itself.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "The kit's fields commit on Enter or blur, so an error shows then.",
  },
  timeOptionInterval: {
    rule: "out-of-scope",
    reason:
      "A list of preset times under the time input, which no caller in the app shows.",
  },
  calendar: {
    rule: "out-of-scope",
    reason: "The port draws Gregorian months only.",
  },
  presentation: {
    rule: "out-of-scope",
    reason:
      "The bottom sheet and the native pickers under a finger; the popover is the one presentation.",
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

// Astryx dims both boxes while loading, as while disabled.
const segmentStyles = (
  size: DateTimeInputSize,
  status: FieldStatusType | undefined,
  isOff: boolean,
) => [
  wrapperStyles.base,
  wrapperStyles.textField,
  inputRowSizeStyles[size],
  styles.segment,
  isOff && wrapperStyles.disabled,
  status !== undefined && statusBorderStyles[status],
  status !== undefined && !isOff && statusHoverShadowStyles[status],
];

/**
 * A labelled date and time field with Astryx's look, over the kit's
 * `DatePicker` and `TimeField`: the label, the description when there is
 * one, the date box with its calendar button, the time box with its clock,
 * the message box below them, and the calendar in a popover. The field
 * keeps whether its popover shows and a time typed before a day, so a view
 * that draws several gives each a `key`.
 */
export const DateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
) => {
  const size = options.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  const timePlaceholder = options.timePlaceholder ?? "Select a time";
  return HeldDateTimeInput(h, {
    key: options.key,
    props: {
      ...props,
      increment: options.timeIncrement,
      disabled: props.disabled,
      isLoading,
      required: props.required ?? isRequired,
      dateConstraints: options.dateConstraints,
    },
    onEmit: options.onEmit,
    view: (field) => {
      const refused = field.refused ?? field.time.refused;
      return TextField(h, {
        id: "date-time-input",
        look: { ...options, statusVariant: "detached" },
        props: {
          disabled: props.disabled,
          invalid: refused === undefined ? invalid : true,
        },
        error: refused?.message ?? options.error,
        control: ({ control, status, isDisabled, describedBy }) => {
          const isOff = isDisabled || isLoading;
          const { time } = field;
          const isDateInvalid = invalid === true || field.refused !== undefined;
          const dateStatus =
            time.refused === undefined || isDateInvalid
              ? status
              : options.status?.type;
          return [
            withStyleX(
              withThemeProps(elementOf(h, "div"), "date-time-input", {
                size,
                status,
                disabled: isDisabled ? "disabled" : undefined,
              }),
              [styles.row, options.controlXstyle],
            ).children(
              dateSegment(h, {
                picker: field,
                anchor: field.anchor,
                isOff,
                theme: {
                  segment: "date-time-input-date-segment",
                  toggleIcon: "date-time-input-toggle-icon",
                  props: { size, status: dateStatus },
                },
                xstyle: segmentStyles(size, dateStatus, isOff),
                input: withStyleX(
                  field.input(field.entry.reader(control(h.input))),
                  [
                    textInputStyles.input,
                    isOff && textInputStyles.inputDisabled,
                  ],
                )
                  .attr("type", "text")
                  .attr("aria-busy", isLoading ? "true" : undefined)
                  .attr("placeholder", options.placeholder ?? "Select a date")
                  .attr("autocomplete", "off")
                  .attr(
                    "aria-invalid",
                    isDateInvalid && !isDisabled ? "true" : undefined,
                  )
                  .attr("aria-describedby", describedBy),
                trailing: [
                  options.hasClear === true &&
                    props.value !== null &&
                    props.readOnly !== true &&
                    !isOff &&
                    clearButton(
                      h,
                      `Clear ${options.label}`,
                      field.clear(elementOf(h, "button")),
                    ).key("clear"),
                  ...fieldEnd(h, { isLoading, status, isAttached: false }),
                ],
              }),
              timeSegment(h, {
                theme: {
                  segment: "date-time-input-time-segment",
                  clockIcon: "date-time-input-clock-icon",
                  props: { size, status },
                },
                xstyle: segmentStyles(size, status, isOff),
                input: withStyleX(time.input(time.edits(h.input)), [
                  textInputStyles.input,
                  isOff && textInputStyles.inputDisabled,
                ])
                  .attr(
                    "placeholder",
                    field.timeFocused && time.inputValue === "" && !isOff
                      ? timeHint(time.pattern)
                      : timePlaceholder,
                  )
                  .attr("autocomplete", "off")
                  .attr("aria-busy", isLoading ? "true" : undefined)
                  .attr(
                    "aria-label",
                    options.timeLabel ?? `${options.label} time`,
                  )
                  .attr("aria-required", isRequired ? "true" : undefined)
                  .attr(
                    "aria-invalid",
                    invalid === true || time.refused !== undefined
                      ? "true"
                      : undefined,
                  )
                  .attr("aria-describedby", describedBy),
                trailing: [],
              }),
            ),
            datePopover(
              h,
              field,
              singleState({
                value: field.value,
                today: props.today,
                min: props.min === undefined ? undefined : dayOf(props.min),
                max: props.max === undefined ? undefined : dayOf(props.max),
                month: field.months[0].month,
                disabled: isDisabled,
              }),
              {
                dateConstraints: constraintsWhileLoading(
                  isLoading,
                  options.dateConstraints,
                ),
              },
              field.opening,
            ),
          ];
        },
      });
    },
  });
};
