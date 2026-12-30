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
 * The calendar uses Gregorian months.
 */

import type { DateTimeInputTimeOptionInterval } from "@astryxdesign/core/DateTimeInput";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitCalendar from "effect/ui/kit/Calendar";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { Button } from "./Button.ts";
import {
  type CalendarLookProps,
  DateConstraints,
  drawCalendar,
  unavailableDays,
} from "./Calendar.ts";
import { clearButton } from "./clearButton.ts";
import {
  type DateInputEvents,
  DateInputProps,
  datePopover,
  dateSegment,
  fieldEnd,
  HeldDateInput,
  monthOf,
  pickerButtonStyles,
} from "./DateInput.ts";
import { dateMessagesOf } from "./dateMessages.ts";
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
import { LOCALE, localeIn, localeOf } from "./locale.ts";
import { NativeDate, nativeTime } from "./nativeDateTime.ts";
import {
  type NativePicker,
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { scopeReads } from "./scope.ts";
import { Selector } from "./Selector.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import { sheetTimeLabel, timeSegment } from "./TimeInput.ts";
import { timeOptions } from "./timeOptions.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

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
  /** The form's single local date-time entry. */
  readonly name?: string | undefined;
  readonly form?: string | undefined;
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
  /** Auto opens the date and time picker in a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  /** Uses the browser's date and time controls on touch devices or on every device. */
  readonly nativePicker?: NativePicker | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  readonly timeOptionInterval?: DateTimeInputTimeOptionInterval | undefined;
  /** `md` by default. */
  readonly size?: DateTimeInputSize | undefined;
  /** The date input's text while it is empty. Defaults to a localized prompt. */
  readonly placeholder?: string | undefined;
  /** The time input's text while it is empty. Defaults to a localized prompt. */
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
const dateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
  tracksPresentation?: boolean,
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
    props: {
      ...date,
      ...shared,
      ...(props.name !== undefined && { name: undefined }),
      form: props.form ?? date.form,
      dateConstraints: options.dateConstraints,
      tracksPresentation,
    },
    onEmit: options.onEmit && { Picked: options.onEmit.Picked },
    view: (picker) =>
      KitTimeField.TimeField(h, {
        props: {
          ...time,
          ...shared,
          ...(props.name !== undefined && { name: undefined }),
          form: props.form ?? time.form,
          locale: localeOf(h),
        },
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
                combinedFormValue(h, options),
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
                    .attr(
                      "placeholder",
                      options.placeholder ?? dateMessagesOf(h).datePlaceholder,
                    )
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
                        : (options.timePlaceholder ??
                            dateMessagesOf(h).timePlaceholder),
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

const combinedFormValue = <M>(
  h: Html.H<M>,
  { props, isLoading }: DateTimeInputOptions<M>,
) =>
  props.name !== undefined &&
  h.input
    .attrs({
      type: "hidden",
      name: props.name,
      form: props.form,
      value:
        props.date.value === null || props.time.value === null
          ? ""
          : `${DateTime.formatIsoDateUtc(DateTime.removeTime(props.date.value))}T${props.time.value}`,
    })
    .disabled(props.disabled === true || isLoading === true);

const dateTimeClear = <M>(h: Html.H<M>, options: DateTimeInputOptions<M>) =>
  options.hasClear === true &&
  options.props.disabled !== true &&
  options.props.readOnly !== true &&
  options.isLoading !== true &&
  (options.props.date.value !== null || options.props.time.value !== null)
    ? clearButton(
        h,
        `Clear ${options.label}`,
        h.button
          .attr("type", "button")
          .on("click", () => options.onEmit?.Cleared()),
      )
    : undefined;

const nativeDateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
) => {
  const { props, label } = options;
  const { date, time } = props;
  const disabled = props.disabled === true || options.isLoading === true;
  const shared = {
    disabled,
    required: props.required ?? resolveOptionality(options).isRequired,
    readOnly: props.readOnly,
  };
  const xstyle = [
    wrapperStyles.base,
    wrapperStyles.textField,
    textInputStyles.input,
    inputRowSizeStyles[options.size ?? "md"],
  ];
  return NativeDate(h, {
    key: options.key,
    props: {
      ...date,
      ...shared,
      name: props.name === undefined ? date.name : undefined,
      form: props.form ?? date.form,
      value: date.value === null ? null : DateTime.removeTime(date.value),
      min: date.min === undefined ? undefined : DateTime.removeTime(date.min),
      max: date.max === undefined ? undefined : DateTime.removeTime(date.max),
      dateConstraints: options.dateConstraints,
    },
    onEmit: options.onEmit && { Picked: options.onEmit.Picked },
    view: ({ invalid, input }) =>
      TextField(h, {
        id: "native-date-time",
        key: options.key,
        look: options,
        props: { disabled, invalid: invalid || props.invalid === true },
        error:
          options.error ?? (invalid ? "Choose an available date" : undefined),
        isGroup: true,
        control: (field) =>
          withStyleX(field.group(h.div), [
            styles.row,
            options.controlXstyle,
          ]).children(
            withStyleX(input(field.member(h.input)), xstyle).attrs({
              "aria-label": label,
              "aria-describedby": field.describedBy,
            }),
            withStyleX(
              field.member(
                nativeTime(
                  h,
                  {
                    ...time,
                    ...shared,
                    form: props.form ?? time.form,
                    name: props.name === undefined ? time.name : undefined,
                  },
                  options.onEmit?.Committed,
                ),
              ),
              xstyle,
            ).attrs({
              "aria-label": options.timeLabel ?? `${label} time`,
              "aria-describedby": field.describedBy,
            }),
            combinedFormValue(h, options),
            dateTimeClear(h, options),
          ),
      }),
  });
};

const DateTimeDraft = Schema.Struct({
  date: Schema.NullOr(Schema.DateTimeUtc),
  time: KitTimeField.TimeFieldProps.fields.value,
});
const DateTimeSheetMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  Picked: { date: Schema.DateTimeUtc },
  Committed: { time: KitTimeField.TimeFieldProps.fields.value },
  ChangedMonth: { month: Schema.DateTimeUtc },
  Accepted: {},
  FocusedFormControl: {},
});
const DateTimeSheetEvents = UiSchema.TaggedEnum({
  Picked: { date: Schema.NullOr(Schema.DateTimeUtc) },
  Committed: { time: KitTimeField.TimeFieldProps.fields.value },
});

const SheetDateTimeTrigger = Html.ref("AstryxDateTimeSheet.trigger", "button");

const SheetDateTime = Html.component({
  name: "AstryxDateTimeSheet",
  props: Schema.Struct({
    date: DateInputProps,
    time: KitTimeField.TimeFieldProps,
    dateConstraints: Schema.optional(DateConstraints),
    draft: DateTimeDraft,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    month: Schema.DateTimeUtc,
    draft: DateTimeDraft,
  }),
  events: DateTimeSheetEvents,
  message: DateTimeSheetMessage,
  reads: {
    ...scopeReads,
    presentation: { provider: PresentationKey, optional: true },
  },
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    month: monthOf(props.date),
    draft: props.draft,
  }),
  update: {
    Opened: ($) =>
      $.set({
        open: true,
        month: monthOf($.props.date),
        draft: $.props.draft,
      }).send(PresentationKey, presentationOpenChanged(true)),
    Closed: ($) =>
      $.evolve({ open: false }).send(
        PresentationKey,
        presentationOpenChanged(false),
      ),
    Picked: ($, { date }) => $.evolve({ draft: { ...$.model.draft, date } }),
    Committed: ($, { time }) => $.evolve({ draft: { ...$.model.draft, time } }),
    ChangedMonth: ($, { month }) => $.evolve({ month }),
    FocusedFormControl: ($) =>
      $.run(
        HtmlCommand.Focus.make({ ref: SheetDateTimeTrigger }).pipe(
          Command.asNoop,
        ),
      ),
    Accepted: ($) => {
      const { date, time } = $.model.draft;
      if ($.props.date.required && (date === null || time === null))
        return $.model;
      const closed = $.evolve({ open: false }).send(
        PresentationKey,
        presentationOpenChanged(false),
      );
      if ($.props.date.readOnly === true) return closed;
      const before = $.props.draft.date;
      const sameDate =
        before === null || date === null
          ? before === date
          : DateTime.Equivalence(before, date);
      const picked = sameDate
        ? closed
        : closed.emit(DateTimeSheetEvents.Picked({ date }));
      return $.props.draft.time === time
        ? picked
        : picked.emit(DateTimeSheetEvents.Committed({ time }));
    },
  },
  parts: (p, model) =>
    p.child(KitDrawer.Drawer, {
      props: {
        open: model.open,
        swipeDirection: "down",
        virtualKeyboard: true,
      },
      onEmit: {
        RequestedOpen: () => DateTimeSheetMessage.Opened(),
        RequestedClose: () => DateTimeSheetMessage.Closed(),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      parts: (sheet) =>
        p.child(KitCalendar.Calendar, {
          props: {
            ...p.props.date,
            value: model.draft.date,
            month: model.month,
            locale: localeIn(p.reads.scope),
            unavailable: unavailableDays(
              { month: model.month, months: p.props.date.months },
              p.props.dateConstraints,
            ),
          },
          onEmit: {
            Picked: ({ date }) => DateTimeSheetMessage.Picked({ date }),
            RequestedMonth: ({ month }) =>
              DateTimeSheetMessage.ChangedMonth({ month }),
          },
          parts: (calendar) =>
            p.child(KitTimeField.TimeField, {
              props: {
                ...p.props.time,
                value: model.draft.time,
                name: undefined,
                form: "",
                locale: localeIn(p.reads.scope),
              },
              onEmit: {
                Committed: ({ time }) =>
                  DateTimeSheetMessage.Committed({ time }),
              },
              parts: (time) => ({
                open: model.open,
                sheet,
                calendar,
                time,
                trigger: p.part(sheet.trigger, (b) =>
                  b.ref(SheetDateTimeTrigger),
                ),
                formControl: p.part("input", (b) =>
                  b.on("focus", DateTimeSheetMessage.FocusedFormControl()),
                ),
                done: p.part("button", (b) =>
                  b
                    .attr("type", "button")
                    .on("click", DateTimeSheetMessage.Accepted()),
                ),
              }),
            }),
        }),
    }),
});

const sheetDateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
) => {
  const { props, label } = options;
  const disabled = props.disabled === true || options.isLoading === true;
  const required = props.required ?? resolveOptionality(options).isRequired;
  const shared = { disabled, readOnly: props.readOnly, required };
  const timeLabel = options.timeLabel ?? `${label} time`;
  const date =
    props.date.value === null ? null : DateTime.removeTime(props.date.value);
  const locale = localeOf(h);
  const dateLabel =
    date === null
      ? (options.placeholder ?? dateMessagesOf(h).datePlaceholder)
      : locale === LOCALE
        ? DateTime.formatIsoDateUtc(date)
        : DateTime.formatIntl(
            date,
            new Intl.DateTimeFormat(locale, {
              calendar: "gregory",
              timeZone: "UTC",
              year: "numeric",
              month: "numeric",
              day: "numeric",
            }),
          );
  const xstyle = segmentStyles(options.size ?? "md", undefined, disabled);
  return SheetDateTime(h, {
    key: options.key,
    props: {
      date: { ...props.date, ...shared },
      time: { ...props.time, ...shared },
      draft: { date, time: props.time.value },
      dateConstraints: options.dateConstraints,
    },
    onEmit: options.onEmit,
    view: ({ sheet, open, calendar, time, done, trigger, formControl }) =>
      TextField(h, {
        id: "sheet-date-time",
        key: options.key,
        look: options,
        props: { disabled, invalid: props.invalid },
        error: options.error,
        control: (field) => [
          combinedFormValue(h, options),
          ...(props.name === undefined
            ? [
                {
                  ...props.date,
                  value: date === null ? "" : DateTime.formatIsoDateUtc(date),
                },
                { ...props.time, value: props.time.value ?? "" },
              ]
            : [
                {
                  form: props.form,
                  name: undefined,
                  value:
                    date === null || props.time.value === null
                      ? ""
                      : "selected",
                },
              ]
          ).map(
            ({ name, form, value }, index) =>
              (required || name !== undefined) &&
              withStyleX(
                formControl(h.input)
                  .key(String(index))
                  .attrs({
                    type: required ? "text" : "hidden",
                    name,
                    "aria-hidden": "true",
                    tabindex: "-1",
                    required: required ? "" : undefined,
                    form,
                    readonly: props.readOnly === true ? "" : undefined,
                  })
                  .disabled(disabled)
                  .value(value),
                visuallyHiddenStyles.visuallyHidden,
              ),
          ),
          withStyleX(
            sheetButtonTrigger(
              trigger,
              disabled,
            )({
              element: field.control(
                h.button.attrs({
                  "aria-label": field.name ?? label,
                  "aria-describedby": field.describedBy,
                }),
              ),
            }),
            xstyle,
          ).children(
            dateLabel,
            " ",
            props.time.value === null
              ? (options.timePlaceholder ?? dateMessagesOf(h).timePlaceholder)
              : sheetTimeLabel(locale, props.time.value, props.time),
          ),
          dateTimeClear(h, options),
          bottomSheetView(
            h,
            { label, height: "capped", props: { open } },
            sheet,
            () => [
              drawCalendar(h, calendar),
              withStyleX(time.input(h.input), [
                textInputStyles.input,
                xstyle,
              ]).attrs({ "aria-label": timeLabel, placeholder: time.pattern }),
              Button(h, {
                label: "Done",
                element: done(h.button),
              }),
            ],
          ),
        ],
      }),
  });
};

export const DateTimeInput = <M>(
  h: Html.H<M>,
  options: DateTimeInputOptions<M>,
) => {
  const presentation = options.presentation ?? "popover";
  const { nativePicker } = options;
  if (
    presentation === "popover" &&
    (nativePicker === undefined || nativePicker === "never")
  )
    return dateTimeInput(h, options);
  return popupPresentation(
    h,
    options.key,
    { presentation, nativePicker },
    (surface) =>
      surface === "native"
        ? nativeDateTimeInput(h, options)
        : surface === "sheet"
          ? sheetDateTimeInput(h, options)
          : dateTimeInput(h, options, true),
  );
};
