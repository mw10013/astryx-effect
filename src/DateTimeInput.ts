// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateTimeInput`, its typed field for a fine pointer: the kit's
 * `DatePicker` and `TimeField` side by side in one `fieldParts.ts` group, with the
 * look of Astryx 0.7.35 `DateTimeInput/DateTimeInput.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/DatePicker` and
 * `effect/ui/kit/TimeField` document it. The day and the time are separate
 * values, which the app joins; `min` and `max` bound the days. A rule on the
 * time, or on a typed day that `dateConstraints` refuses, is the app's to
 * check, with `props.invalid` and `error`. The clear button sends `Cleared`,
 * which the app answers by emptying both.
 *
 * The clock opens a Selector for presets, leaving the typed field editable.
 * Left out: the bottom sheet and the native pickers
 * under a finger; calendar systems other than Gregorian.
 */

import type { DateTimeInputTimeOptionInterval } from "@astryxdesign/core/DateTimeInput";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitTimeField from "effect/ui/kit/TimeField";

import type { CalendarLookProps } from "./Calendar.ts";
import { clearButton } from "./clearButton.ts";
import {
  type DateInputEvents,
  type DateInputProps,
  datePopover,
  dateSegment,
  fieldEnd,
  HeldDateInput,
  pickerButtonStyles,
} from "./DateInput.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Selector } from "./Selector.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import { timeSegment } from "./TimeInput.ts";
import { timeOptions } from "./timeOptions.ts";

export type DateTimeInputSize = "sm" | "md" | "lg";

// Copied from Astryx 0.7.35 `DateTimeInput/DateTimeInput.tsx`.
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

type SharedProp = "disabled" | "readOnly" | "required";

export interface DateTimeInputProps extends Pick<DateInputProps, SharedProp> {
  /** The kit's `DatePicker` props, as `DateInput` takes them. */
  readonly date: Omit<DateInputProps, SharedProp>;
  /** The kit's `TimeField` props, `locale` aside. */
  readonly time: Omit<KitTimeField.TimeFieldProps, "locale" | SharedProp>;
  readonly invalid?: boolean | undefined;
}

/** The props that draw the field, with Astryx's names and values. */
export interface DateTimeInputLookProps
  extends
    Omit<FieldLookProps, "statusVariant">,
    Pick<CalendarLookProps, "dateConstraints"> {
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  readonly timeOptionInterval?: DateTimeInputTimeOptionInterval | undefined;
  /** `md` by default. */
  readonly size?: DateTimeInputSize | undefined;
  /** The date input's text while it is empty; "Select a date" by default. */
  readonly placeholder?: string | undefined;
  /** The time input's text while it is empty; "Select a time" by default. */
  readonly timePlaceholder?: string | undefined;
  /** The time input's name; the label and " time" by default. */
  readonly timeLabel?: string | undefined;
  /** The button that clears the day and the time. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which disables it. */
  readonly isLoading?: boolean | undefined;
}

export interface DateTimeInputOptions<M> extends DateTimeInputLookProps {
  /** Names the instance under its parent; it and a `DateInput` there each need one. */
  readonly key?: string | undefined;
  readonly props: DateTimeInputProps;
  /** The kit's `Picked` and `Committed`, and `Cleared` for the clear button. */
  readonly onEmit?:
    | {
        readonly Picked: (event: typeof DateInputEvents.Type) => M | undefined;
        readonly Committed: (
          event: KitTimeField.TimeFieldEvents,
        ) => M | undefined;
        readonly Cleared: () => M | undefined;
      }
    | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const DateTimeInputOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The kit's `props.date.value` and `props.time.value`.",
  },
  onChange: {
    rule: "kit-owns-it",
    reason: "The kit's `Picked` and `Committed`, and the port's `Cleared`.",
  },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  min: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.date.min` bounds the days; the app checks the time and sets `props.invalid` and `error`.",
  },
  max: {
    rule: "kit-owns-it",
    reason: "The kit's `props.date.max`; see `min`.",
  },
  timeIncrement: {
    rule: "kit-owns-it",
    reason: "The kit's `TimeField` has no arrow stepping.",
  },
  hasSeconds: {
    rule: "kit-owns-it",
    reason: "The kit's `props.time.seconds`.",
  },
  hourFormat: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.time.hourCycle`, `h12` for `12h` and `h23` for `24h`.",
  },
  numberOfMonths: {
    rule: "kit-owns-it",
    reason: "The kit's `props.date.months`.",
  },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.date.firstDayOfWeek`, Sunday unless it says otherwise.",
  },
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason:
      "Text the kit's fields can't read reverts on blur, so no entry error arises.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "No entry error arises; see `onEntryErrorChange`.",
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
  statusBoxStyles(status, isOff),
];

/**
 * A labelled date and time field with Astryx's look, over the kit's
 * `DatePicker` and `TimeField`: the label, the description when there is
 * one, the date box with its calendar button, the time box with its clock,
 * the message box below them, and the calendar in a popover. The field keeps
 * whether its popover shows, so a view that draws several gives each a `key`.
 */
export const DateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
) => {
  const size = options.size ?? "md";
  const { date, time, invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const interval = options.timeOptionInterval;
  const timeLabel = options.timeLabel ?? `${options.label} time`;
  const anchor =
    interval === undefined
      ? undefined
      : h.id("time-options", options.key ?? options.label);
  const { isRequired } = resolveOptionality(options);
  const shared = {
    disabled: props.disabled === true || isLoading,
    readOnly: props.readOnly,
    required: props.required ?? isRequired,
  };
  return HeldDateInput(h, {
    key: options.key,
    props: { ...date, ...shared, dateConstraints: options.dateConstraints },
    onEmit: options.onEmit && { Picked: options.onEmit.Picked },
    view: (picker) =>
      KitTimeField.TimeField(h, {
        props: { ...time, ...shared, locale: LOCALE },
        onEmit: options.onEmit && { Committed: options.onEmit.Committed },
        view: (timeField) =>
          TextField(h, {
            id: "date-time-input",
            key: options.key,
            disabledMessage: options.disabledMessage,
            look: { ...options, statusVariant: "detached" },
            props: { disabled: props.disabled, invalid },
            error: options.error,
            isGroup: true,
            control: ({
              group,
              member,
              status,
              isDisabled,
              isFocused,
              describedBy,
            }) => {
              const isOff = isDisabled || isLoading;
              const inputXstyle = [
                textInputStyles.input,
                isOff && textInputStyles.inputDisabled,
              ];
              return withStyleX(
                withThemeProps(group(elementOf(h, "div")), "date-time-input", {
                  size,
                  status,
                  disabled: isDisabled ? "disabled" : undefined,
                }),
                [styles.row, options.controlXstyle],
              ).children(
                dateSegment(h, {
                  picker,
                  anchor: picker.anchorId,
                  isOff,
                  theme: {
                    segment: "date-time-input-date-segment",
                    toggleIcon: "date-time-input-toggle-icon",
                    props: { size, status },
                  },
                  xstyle: segmentStyles(size, status, isOff),
                  input: withStyleX(picker.input(member(h.input)), inputXstyle)
                    .attr("placeholder", options.placeholder ?? "Select a date")
                    .attr("aria-label", options.label)
                    .attr("aria-describedby", describedBy),
                  trailing: [
                    options.hasClear === true &&
                      (date.value !== null || time.value !== null) &&
                      !isOff &&
                      !picker.readOnly &&
                      clearButton(
                        h,
                        `Clear ${options.label}`,
                        picker
                          .clear(h.button)
                          .on("click", () => options.onEmit?.Cleared()),
                      ),
                    ...fieldEnd(h, { isLoading, status, isAttached: false }),
                  ],
                }),
                timeSegment(h, {
                  anchor,
                  renderClock:
                    interval === undefined
                      ? undefined
                      : (icon) => {
                          const items = timeOptions(interval, time);
                          return Selector(h, {
                            key: options.key,
                            label: `Choose ${timeLabel}`,
                            size,
                            props: {
                              items,
                              value: items.some(
                                (item) => item.value === time.value,
                              )
                                ? time.value
                                : null,
                              disabled: isOff || timeField.readOnly,
                              anchor,
                              side: "bottom",
                            },
                            onEmit: {
                              Picked: ({ value }) =>
                                typeof value === "string"
                                  ? options.onEmit?.Committed(
                                      KitTimeField.TimeFieldEvents.Committed({
                                        time: KitTimeField.TimeOfDay.make(
                                          value,
                                        ),
                                      }),
                                    )
                                  : undefined,
                            },
                            renderTrigger: ({ trigger }) =>
                              withStyleX(
                                trigger(h.button),
                                pickerButtonStyles,
                              ).children(icon),
                          });
                        },
                  theme: {
                    segment: "date-time-input-time-segment",
                    clockIcon: "date-time-input-clock-icon",
                    props: { size, status },
                  },
                  xstyle: segmentStyles(size, status, isOff),
                  input: withStyleX(
                    timeField.input(member(h.input)),
                    inputXstyle,
                  )
                    .attr(
                      "placeholder",
                      isFocused
                        ? timeField.pattern
                        : (options.timePlaceholder ?? "Select a time"),
                    )
                    .attr("aria-label", timeLabel)
                    .attr("aria-describedby", describedBy),
                  trailing: [],
                }),
                datePopover(h, picker),
              );
            },
          }),
      }),
  });
};
