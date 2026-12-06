// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateInput`, its pointer field ported from Astryx 0.7.19
 * `DateInput/DateInput.tsx` and drawn on the kit's `DatePicker`: the typed
 * field, the calendar button before it, and the calendar in a popover below
 * the field, drawn by `Calendar.ts`. The field around it, its label,
 * description and message box, is `field.ts`'s.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's,
 * as `effect/ui/kit/DatePicker` and `effect/ui/kit/Field` document them:
 * the value, `today`, `min`, `max`, the first day of the week, `months`,
 * `disabled`, `readOnly`, `name`, `required` and `invalid`. The caller holds
 * the value and handles `Picked`, for a typed date, a day pressed and the
 * clear button. The field holds whether the popover shows and its month,
 * which opens on the value's month, or today's.
 *
 * The input is the kit's `DateField`, which shows and reads the locale's
 * numeric date, such as 6/18/2025, where Astryx shows `format`'s, by default
 * June 18, 2025, and reads many spellings. Text it can't read reverts on
 * blur, where Astryx keeps it and reports an entry error.
 *
 * Left out: a click or ArrowDown in the input opening the popover, where
 * the kit opens it from the button alone; the popover's hidden close button;
 * the bottom sheet and the native picker under a finger; calendar systems
 * other than Gregorian.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Html from "effect/ui/html/Html";
import * as KitDatePicker from "effect/ui/kit/DatePicker";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "./Button.ts";
import {
  type CalendarLookProps,
  drawCalendar,
  singleState,
} from "./Calendar.ts";
import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
  statusBorderStyles,
  statusHoverShadowStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";

export type DateInputSize = "sm" | "md" | "lg";
export type DateInputStatusType = FieldStatusType;
export type DateInputLookStatusType = FieldLookStatusType;
export type DateInputStatusVariant = FieldStatusVariant;

// Copied from Astryx 0.7.19 `DateInput/DateInput.tsx`.
const styles = stylex.create({
  iconButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
  },
  iconButtonDisabled: {
    cursor: "default",
  },
  inputInvalid: {
    color: colorVars["--color-text-secondary"],
  },
  minWidth: {
    minWidth: 180,
  },
});

// Copied from Astryx 0.7.19 `Field/InputClearButton.tsx`, without its
// pointer-only hit area.
const clearStyles = stylex.create({
  button: {
    height: "20px",
    flexShrink: 0,
  },
});

const {
  open: _open,
  month: _month,
  locale: _locale,
  ...pickerFields
} = KitDatePicker.DatePickerProps.fields;

/** The kit's `DatePickerProps` without `open`, `month` and `locale`. */
export const DateInputProps = Schema.Struct(pickerFields);
export type DateInputProps = typeof DateInputProps.Type;

/** What the field emits: the kit's `Picked`, a null date when cleared. */
export const DateInputEvents = UiSchema.TaggedEnum({
  Picked: { date: Schema.NullOr(Schema.DateTimeUtc) },
});

const DateInputMessage = UiSchema.TaggedEnum({
  PickedDateInput: { date: Schema.NullOr(Schema.DateTimeUtc) },
  RequestedOpenDateInput: {},
  RequestedCloseDateInput: {},
  RequestedMonthDateInput: { month: Schema.DateTimeUtc },
  ClearedDateInput: {},
});

/**
 * The month the popover opens on: the value's, else today's clamped into
 * `min` and `max`, as Astryx's calendar opens.
 */
const monthOf = (props: DateInputProps) => {
  const today = DateTime.toUtc(props.today);
  const clamped =
    props.min !== undefined && DateTime.isLessThan(today, props.min)
      ? props.min
      : props.max !== undefined && DateTime.isGreaterThan(today, props.max)
        ? props.max
        : today;
  return DateTime.startOf(DateTime.toUtc(props.value ?? clamped), "month");
};

/**
 * The kit's `DatePicker` with `open` and its month in its Model. It grants
 * each request and passes `Picked` on. Its parts are the kit's, `anchor`,
 * the id the popover lines up with, and `clear`, the clear button.
 */
const HeldDateInput = Html.component({
  name: "AstryxDateInput",
  props: DateInputProps,
  model: Schema.Struct({ open: Schema.Boolean, month: Schema.DateTimeUtc }),
  message: DateInputMessage,
  events: DateInputEvents,
  restore: false,
}).make({
  init: ({ props }) => ({ open: false, month: monthOf(props) }),
  update: {
    PickedDateInput: ($, { date }) => $.emit(DateInputEvents.Picked({ date })),
    RequestedOpenDateInput: ($) =>
      $.evolve({ open: true, month: monthOf($.props) }),
    RequestedCloseDateInput: ($) => $.evolve({ open: false }),
    RequestedMonthDateInput: ($, { month }) => $.evolve({ month }),
    ClearedDateInput: ($) => $.emit(DateInputEvents.Picked({ date: null })),
  },
  parts: (p, model) => {
    const anchor = p.id("anchor");
    return p.child(KitDatePicker.DatePicker, {
      props: {
        ...p.props,
        open: model.open,
        month: model.month,
        locale: LOCALE,
        firstDayOfWeek: p.props.firstDayOfWeek ?? 0,
        anchor,
      },
      onEmit: {
        Picked: ({ date }) => DateInputMessage.PickedDateInput({ date }),
        RequestedOpen: () => DateInputMessage.RequestedOpenDateInput(),
        RequestedClose: () => DateInputMessage.RequestedCloseDateInput(),
        RequestedMonth: ({ month }) =>
          DateInputMessage.RequestedMonthDateInput({ month }),
      },
      parts: (picker) => ({
        ...picker,
        anchor,
        clear: p.part("button", (b) =>
          b
            .attr("type", "button")
            .on("click", () => DateInputMessage.ClearedDateInput()),
        ),
      }),
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldDateInput<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface DateInputLookProps
  extends
    FieldLookProps,
    Omit<
      CalendarLookProps,
      "xstyle" | "hasOutsideDays" | "hasWeekNumbers" | "hasVariableRowCount"
    > {
  /** `md` by default. */
  readonly size?: DateInputSize | undefined;
  /** The input's text while it is empty; "Select a date" by default. */
  readonly placeholder?: string | undefined;
  /** The button that clears a value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which disables it. */
  readonly isLoading?: boolean | undefined;
}

export interface DateInputOptions<M> extends DateInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `open`, `month` and `locale` aside, and `Field`'s `invalid`. */
  readonly props: DateInputProps & { readonly invalid?: boolean | undefined };
  /** The kit's `Picked`. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const DateInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  numberOfMonths: { rule: "kit-owns-it", reason: "The kit's `props.months`." },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.firstDayOfWeek`, Sunday unless it says otherwise.",
  },
  format: {
    rule: "kit-owns-it",
    reason: "The kit's `DateField` shows the locale's numeric date.",
  },
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason:
      "Text the kit's `DateField` can't read reverts on blur, so no entry error arises.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "No entry error arises; see `onEntryErrorChange`.",
  },
  calendar: { rule: "out-of-scope", reason: "The kit's grid is Gregorian." },
  presentation: {
    rule: "out-of-scope",
    reason:
      "The bottom sheet and the native picker under a finger; the popover is the one presentation.",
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

/** Astryx's clear button: a small ghost button with the `close` glyph. */
export const clearButton = <M>(
  h: Html.H<M>,
  label: string,
  element: Parameters<typeof Button<M>>[1]["element"] & object,
) =>
  Button(h, {
    label,
    variant: "ghost",
    size: "sm",
    isIconOnly: true,
    icon: withThemeProps(
      Icon(h, { icon: "close", color: "secondary", size: "sm" }),
      "input-clear-icon",
      {},
    ),
    element: withThemeProps(element, "input-clear-button", {}),
    xstyle: clearStyles.button,
  });

/**
 * A labelled date field with Astryx's look, over the kit's `DatePicker`:
 * the label, the description when there is one, the bordered box with the
 * calendar button and the typed date, the message box, and the calendar in
 * a popover. The field keeps whether its popover shows, so a view that draws
 * several gives each a `key`.
 */
export const DateInput = <M>(h: Html.H<M>, options: DateInputOptions<M>) => {
  const size = options.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const isRequired = options.isRequired === true && options.isOptional !== true;
  return HeldDateInput(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || isLoading,
      required: props.required ?? isRequired,
    },
    onEmit: options.onEmit,
    view: (picker) =>
      TextField(h, {
        id: "date-input",
        look: options,
        props: { disabled: props.disabled, invalid },
        error: options.error,
        control: ({ control, status, isAttached, isDisabled, describedBy }) => {
          const isOff = isDisabled || isLoading;
          return [
            withStyleX(
              withThemeProps(elementOf(h, "div"), "date-input", {
                size,
                status,
                disabled: isDisabled ? "disabled" : undefined,
              }),
              [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.minWidth,
                inputRowSizeStyles[size],
                isDisabled && wrapperStyles.disabled,
                status !== undefined && statusBorderStyles[status],
                status !== undefined &&
                  !isOff &&
                  statusHoverShadowStyles[status],
                options.controlXstyle,
              ],
            )
              .attr("id", picker.anchor)
              .children(
                withStyleX(picker.trigger(elementOf(h, "button")), [
                  focusOutlineStyles.focusVisible,
                  styles.iconButton,
                  isOff && styles.iconButtonDisabled,
                ])
                  .attr(
                    "aria-label",
                    picker.open ? "Close calendar" : "Open calendar",
                  )
                  .children(
                    withThemeProps(
                      Icon(h, {
                        icon: "calendar",
                        size: "sm",
                        color: "secondary",
                      }),
                      "date-input-toggle-icon",
                      { state: picker.open ? "expanded" : "collapsed" },
                    ),
                  ),
                withStyleX(picker.input(control(h.input)), [
                  textInputStyles.input,
                  isOff && textInputStyles.inputDisabled,
                ])
                  .attr("type", "text")
                  .attr("placeholder", options.placeholder ?? "Select a date")
                  .attr("autocomplete", "off")
                  .attr("aria-describedby", describedBy),
                options.hasClear === true &&
                  props.value !== null &&
                  !isOff &&
                  clearButton(
                    h,
                    `Clear ${options.label}`,
                    picker.clear(elementOf(h, "button")),
                  ),
                isLoading &&
                  Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
                status !== undefined &&
                  isAttached &&
                  withThemeProps(
                    Icon(h, { icon: status, size: "md", color: status }),
                    "input-status-icon",
                    { size: "md", status },
                  ),
              ),
            picker
              .positioner(
                withStyleX(elementOf(h, "div"), [
                  layerTextReset.reset,
                  overlayPaddingReset.reset,
                  // Astryx's date popover sits on the field, with no gap.
                  popoverPositionerStyles.base,
                ]),
              )
              .children(
                withStyleX(
                  withThemeProps(
                    picker.popup(elementOf(h, "div")),
                    "popover",
                    {},
                  ),
                  [
                    surfaceEdgeStyles.edgeWithFocusRing,
                    popoverStyles.contentWrapper,
                    popoverStyles.surface,
                    POPOVER_ENTRANCE[picker.side],
                  ],
                )
                  .attr("aria-label", "Choose date")
                  .children(
                    // Mounted while closed too, so a day that has focus as
                    // the popover closes hands it back to the button.
                    drawCalendar(
                      h,
                      picker,
                      singleState({
                        ...Struct.pick(props, ["min", "max", "today"]),
                        value: props.value,
                        month: picker.months[0].month,
                        disabled: isOff,
                      }),
                      { dateConstraints: options.dateConstraints },
                    ),
                  ),
              ),
          ];
        },
      }),
  });
};
