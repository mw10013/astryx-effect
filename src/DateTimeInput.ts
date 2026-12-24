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
 * refused time in the time box if it allows it, else the value's time, else
 * `now`. `min` and `max` bound the days, and the times on their days, as
 * Astryx's do. ArrowUp and ArrowDown step the time by
 * `timeIncrement` minutes, as `TimeInput`'s.
 *
 * The date input is the kit's `DateField`, showing the locale's numeric
 * date. A typed day `min`, `max` or `dateConstraints` refuses, a typed time out
 * of range, or text that reads as neither, stays in its box, invalid, and holds
 * back a form that uses the browser's checks, as `DateInput`'s and
 * `TimeInput`'s. The day's message comes first. In a form with `novalidate` a
 * submit button still submits, while the app holds the last value the field
 * took, and with no `name` here, no refused text posts. An app holds that
 * submit while `onEntryErrorChange` last gave an error. While `disabled` or
 * `readOnly`, both boxes show the value, as `DateInput`'s.
 *
 * A time with no day is refused until a day joins it, where Astryx's drops it.
 * Its message waits for Enter in the time box or for focus to leave the whole
 * field, and goes once focus is in the date box or the calendar.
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
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as KitDatePicker from "effect/ui/kit/DatePicker";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  type CalendarLookProps,
  DateConstraints,
  refusalOf,
  singleState,
  unavailableDays,
} from "./Calendar.ts";
import {
  boxAttrs,
  clearButton,
  constraintsWhileLoading,
  DateEntry,
  DateEntryError,
  datePopover,
  dateSegment,
  dateText,
  fieldEnd,
  focusOnClear,
  isSameValue,
  monthOf,
  refusedAttrs,
  RefusedDate,
  refusedEntry,
  SettleMonth,
  SettleText,
  shownMessage,
  tabbableWithText,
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
import { hasSameLimits, reportEntryError } from "./reportEntryError.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import {
  emptyTimeEntry,
  isTimeInRange,
  nextTimeEntry,
  refusedTimeEntry,
  type TimeBounds,
  TimeEntry,
  TimeEntryError,
  type TimeEntryMessage,
  timeEntryMessages,
  timeEntryParts,
  type TimeEntryProps,
  timeEntryUpdate,
  timeHint,
  timeSegment,
  withoutRefusal,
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

/**
 * `DateInput`'s or `TimeInput`'s entry error, and the `box` that shows the
 * text. When both boxes hold one, it is the one whose message shows.
 */
export const DateTimeEntryError = Schema.Union([
  Schema.Struct({ box: Schema.Literal("date"), ...DateEntryError.fields }),
  Schema.Struct({ box: Schema.Literal("time"), ...TimeEntryError.fields }),
]);
export type DateTimeEntryError = typeof DateTimeEntryError.Type;

const HeldDateTimeInputEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.NullOr(Schema.DateTimeUtc) },
  ChangedEntryError: { error: Schema.NullOr(DateTimeEntryError) },
});

const DateTimeInputMessage = UiSchema.TaggedEnum({
  PickedDateDateTimeInput: { date: Schema.NullOr(Schema.DateTimeUtc) },
  ...timeEntryMessages,
  RequestedOpenDateTimeInput: {},
  SettledMonthDateTimeInput: {},
  RequestedCloseDateTimeInput: {},
  FocusedDayDateTimeInput: {},
  FocusedDateDateTimeInput: {},
  LeftDateTimeInput: {},
  EditedDateDateTimeInput: {},
  RefusedDateDateTimeInput: RefusedDate.fields,
  RetriedDateDateTimeInput: {},
  ChangedLimitsDateTimeInput: {},
  DrewPropsDateTimeInput: {},
  ReplacedValueDateTimeInput: { isNewDay: Schema.Boolean },
  RequestedMonthDateTimeInput: { month: Schema.DateTimeUtc },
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

const timeEntryProps = (
  props: DateTimeInputProps & { readonly isLoading?: boolean | undefined },
): TimeEntryProps => ({
  ...Struct.pick(props, [
    "hourCycle",
    "seconds",
    "now",
    "increment",
    "disabled",
    "readOnly",
    "isLoading",
  ]),
  ...boundsOn(props.value, props),
  value: props.value === null ? null : timeOf(props.value),
  day: props.value === null ? "missing" : "held",
});

const pickerMonth = (props: DateTimeInputProps) =>
  monthOf({
    ...props,
    value: props.value === null ? null : dayOf(props.value),
  });

const DateBox = Html.ref("AstryxDateTimeInput", "input");

const HeldProps = Schema.Struct({
  ...DateTimeInputProps.fields,
  dateConstraints: Schema.optional(DateConstraints),
  isLoading: Schema.optional(Schema.Boolean),
});
const HeldModel = Schema.Struct({
  open: Schema.Boolean,
  isOpening: Schema.Boolean,
  month: Schema.DateTimeUtc,
  timeEntry: TimeEntry,
  refused: Schema.NullOr(RefusedDate),
  asksForDay: Schema.Boolean,
  valueFromPickedDay: Schema.NullOr(Schema.DateTimeUtc),
  reportedError: Schema.NullOr(DateTimeEntryError),
});

const refusalsOf = (
  refused: ReturnType<typeof refusedEntry>,
  time: ReturnType<typeof refusedTimeEntry>,
) => {
  const dateMessage = shownMessage(refused);
  const timeMessage = shownMessage(time);
  const dateError = refused && { box: "date" as const, ...refused.error };
  const timeError = time && { box: "time" as const, ...time.error };
  const isTimeFirst = dateMessage === undefined && timeMessage !== undefined;
  return {
    message: dateMessage ?? timeMessage,
    error: (isTimeFirst ? timeError : (dateError ?? timeError)) ?? null,
  };
};

const reportError = reportEntryError<
  typeof HeldModel.Type,
  typeof DateTimeInputMessage.Type,
  typeof HeldDateTimeInputEvents.Type,
  typeof HeldProps.Type,
  DateTimeEntryError
>({
  errorOf: ({ refused, timeEntry }, props) =>
    refusalsOf(
      refusedEntry(props, refused),
      refusedTimeEntry(timeEntry, timeEntryProps(props)),
    ).error,
  changed: (error) => HeldDateTimeInputEvents.ChangedEntryError({ error }),
  drew: DateTimeInputMessage.DrewPropsDateTimeInput(),
});

type HeldUpdate = Component.Update<
  typeof HeldModel.Type,
  typeof DateTimeInputMessage.Type,
  typeof HeldDateTimeInputEvents.Type,
  typeof HeldProps.Type
>;

const updateTime = ($: HeldUpdate, message: TimeEntryMessage) => {
  const { value } = $.props;
  const { entry, committed } = nextTimeEntry(
    $.model.timeEntry,
    message,
    timeEntryProps($.props),
  );
  const isEdit =
    message._tag === "TypedTimeEntry" || message._tag === "SteppedTimeEntry";
  const next = $.evolve({
    timeEntry: () => entry,
    asksForDay: (asks) =>
      message._tag === "HeldEnterTimeEntry" || (asks && !isEdit),
  });
  const time = committed?.time ?? null;
  return reportError.now(
    value === null || time === null
      ? next
      : next.emit(
          HeldDateTimeInputEvents.Picked({ value: combine(value, time) }),
        ),
    $.props,
  );
};

const pickDay = ($: HeldUpdate, day: DateTime.Utc) => {
  const { value, now } = $.props;
  const { timeEntry } = $.model;
  const refused =
    timeEntry.text._tag === "Refused" ? timeEntry.text.time : null;
  const isTaken =
    refused !== null && isTimeInRange(refused, boundsOn(day, $.props));
  const time = isTaken
    ? refused
    : timeForDay(
        day,
        (value === null ? now : timeOf(value)) ?? TimeOfDay.make("00:00"),
        $.props,
      );
  const picked = combine(day, time);
  return reportError.now(
    $.evolve({
      refused: null,
      valueFromPickedDay: () => picked,
      ...(isTaken && { timeEntry: withoutRefusal }),
    }).emit(HeldDateTimeInputEvents.Picked({ value: picked })),
    $.props,
  );
};

const HeldDateTimeInput = Html.component({
  name: "AstryxDateTimeInput",
  props: HeldProps,
  model: HeldModel,
  message: DateTimeInputMessage,
  events: HeldDateTimeInputEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    isOpening: false,
    month: pickerMonth(props),
    timeEntry: emptyTimeEntry,
    refused: null,
    asksForDay: false,
    valueFromPickedDay: null,
    reportedError: null,
  }),
  update: {
    PickedDateDateTimeInput: ($, { date }) => {
      if (date === null) {
        return $.emit(HeldDateTimeInputEvents.Picked({ value: null }));
      }
      return refusalOf($.props, $.props, date) === undefined
        ? pickDay($, date)
        : $.model;
    },
    RetriedDateDateTimeInput: ($) => {
      const refused = refusedEntry($.props, $.model.refused);
      return refused?.error.kind === "uncommitted" &&
        refused.error.date !== null
        ? pickDay($, refused.error.date)
        : $.model;
    },
    ChangedLimitsDateTimeInput: ($) => reportError.afterDraw($, $.props),
    DrewPropsDateTimeInput: ($) => reportError.now($, $.props),
    EditedDateDateTimeInput: ($) =>
      reportError.now($.evolve({ refused: null }), $.props),
    RefusedDateDateTimeInput: ($, { text, date }) =>
      reportError.now($.evolve({ refused: () => ({ text, date }) }), $.props),
    ReplacedValueDateTimeInput: ($, { isNewDay }) => {
      const { valueFromPickedDay } = $.model;
      const isOwnDayPick =
        valueFromPickedDay !== null &&
        Equal.equals($.props.value, valueFromPickedDay);
      return reportError.afterDraw(
        $.evolve({
          valueFromPickedDay: null,
          ...(isNewDay && { refused: null }),
          ...(!isOwnDayPick && { timeEntry: withoutRefusal }),
        }),
        $.props,
      );
    },
    ...timeEntryUpdate(updateTime),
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
      $.model.isOpening || $.model.asksForDay
        ? $.evolve({ isOpening: false, asksForDay: false })
        : $.model,
    FocusedDateDateTimeInput: ($) => $.evolve({ asksForDay: false }),
    LeftDateTimeInput: ($) => $.evolve({ asksForDay: true }),
    RequestedMonthDateTimeInput: ($, { month }) => $.evolve({ month }),
    PressedClearDateTimeInput: ($) => $.model,
    ClickedClearDateTimeInput: ($) =>
      $.run(
        SettleText.make().pipe(
          Command.as(DateTimeInputMessage.ClearedDateTimeInput()),
        ),
      ),
    ClearedDateTimeInput: ($) =>
      reportError.now(
        $.evolve({ refused: null, timeEntry: withoutRefusal })
          .emit(HeldDateTimeInputEvents.Picked({ value: null }))
          .run(focusOnClear(DateBox)),
        $.props,
      ),
  },
  onPropsChange: (props, previous) =>
    Equal.equals(props.value, previous.value)
      ? hasSameLimits(props, previous)
        ? undefined
        : DateTimeInputMessage.ChangedLimitsDateTimeInput()
      : DateTimeInputMessage.ReplacedValueDateTimeInput({
          isNewDay: !isSameValue(props.value, previous.value),
        }),
  parts: (p, model) => {
    const props = p.props;
    const refused = refusedEntry(props, model.refused);
    const anchor = p.id("anchor");
    const day = props.value === null ? null : dayOf(props.value);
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
        Retried: () => DateTimeInputMessage.RetriedDateDateTimeInput(),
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
            timeEntryParts(p, {
              entry: model.timeEntry,
              props: timeEntryProps(props),
              parts: (time) => {
                const isDayMissing = time.refused?.error.kind === "missingDay";
                const { message } = refusalsOf(
                  refused,
                  isDayMissing && !model.asksForDay ? undefined : time.refused,
                );
                return {
                  ...picker,
                  input: p.part(picker.input, (b) =>
                    b
                      .ref(DateBox)
                      .value(dateText(picker, entry.dropped, refused, props))
                      .attrs({
                        ...(refused === undefined
                          ? boxAttrs(entry.box)
                          : refusedAttrs(refused)),
                        ...(isDayMissing && { required: "" }),
                      })
                      .on("focus", () =>
                        DateTimeInputMessage.FocusedDateDateTimeInput(),
                      ),
                  ),
                  entry,
                  isDateRefused:
                    shownMessage(refused) !== undefined ||
                    (isDayMissing && model.asksForDay),
                  message,
                  wrapper: p.part("div", (b) =>
                    b.on("focusout", ({ within }) =>
                      within
                        ? undefined
                        : DateTimeInputMessage.LeftDateTimeInput(),
                    ),
                  ),
                  time,
                  anchor,
                  opening: {
                    isOpening: model.isOpening,
                    grid: p.part("table", (b) =>
                      b.on("focusin", () =>
                        DateTimeInputMessage.FocusedDayDateTimeInput(),
                      ),
                    ),
                  },
                  clear: p.part("button", (b) =>
                    b
                      .attrs(tabbableWithText(picker.inputValue))
                      .on(
                        "mousedown",
                        () => DateTimeInputMessage.PressedClearDateTimeInput(),
                        { preventDefault: true },
                      )
                      .on("click", () =>
                        DateTimeInputMessage.ClickedClearDateTimeInput(),
                      ),
                  ),
                };
              },
            }),
        }),
    });
  },
});

/** Astryx's props that the field takes, with its names and values. */
export interface DateTimeInputLookProps<M = never>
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
  /**
   * The message for each change of the refused text the field shows, with null
   * once there is none. While it isn't null, the app's value isn't what the
   * user sees, so an app that submits from a form with `novalidate`, such as
   * the kit's `Form`, keeps it and holds the submit. An edit sends it at once,
   * and a change of `min`, `max`, `dateConstraints`, `readOnly` or `disabled` once
   * the field has drawn it. A field that leaves the page sends nothing.
   */
  readonly onEntryErrorChange?:
    | ((error: DateTimeEntryError | null) => M | undefined)
    | undefined;
}

export interface DateTimeInputOptions<M> extends DateTimeInputLookProps<M> {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The day and time, the kit's props for each, and `Field`'s `invalid`. */
  readonly props: Omit<DateTimeInputProps, "increment"> & {
    readonly invalid?: boolean | undefined;
  };
  /** `Picked`: the day and time, or null when cleared. */
  readonly onEmit?: View.Child.Options<
    DateTimeInputProps,
    typeof DateTimeInputEvents.Type,
    M
  >["onEmit"];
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
    onEmit: {
      Picked: (event) =>
        typeof options.onEmit === "function"
          ? options.onEmit(event)
          : options.onEmit?.Picked(event),
      ChangedEntryError: ({ error }) => options.onEntryErrorChange?.(error),
    },
    view: (field) => {
      return TextField(h, {
        id: "date-time-input",
        look: { ...options, statusVariant: "detached" },
        props: {
          disabled: props.disabled,
          invalid: field.message === undefined ? invalid : true,
        },
        error: field.message ?? options.error,
        root: field.wrapper(elementOf(h, "div")),
        control: ({ control, status, isDisabled, describedBy }) => {
          const isOff = isDisabled || isLoading;
          const { time } = field;
          const isDateInvalid = invalid === true || field.isDateRefused;
          const isTimeRefused =
            shownMessage(time.refused) !== undefined &&
            time.refused?.error.kind !== "missingDay";
          const dateStatus =
            !isTimeRefused || isDateInvalid ? status : options.status?.type;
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
                    time.isFocused && time.inputValue === "" && !isOff
                      ? timeHint(time.pattern)
                      : timePlaceholder,
                  )
                  .attr("autocomplete", "off")
                  // The browser checks no `pattern` on an empty input.
                  .attr("required", time.refused === undefined ? undefined : "")
                  .attr("aria-busy", isLoading ? "true" : undefined)
                  .attr(
                    "aria-label",
                    options.timeLabel ?? `${options.label} time`,
                  )
                  .attr("aria-required", isRequired ? "true" : undefined)
                  .attr(
                    "aria-invalid",
                    invalid === true || isTimeRefused ? "true" : undefined,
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
