// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateInput`, its typed field for a fine pointer: the kit's
 * `DatePicker` inside `fieldParts.ts`'s field, with the look of Astryx 0.7.35
 * `DateInput/DateInput.tsx`. `Calendar.ts` draws the popover's calendar.
 *
 * The behavior is the kit's, as `effect/ui/kit/DatePicker` documents it. The
 * port holds only whether the popover shows and its month. `dateConstraints`
 * applies to the calendar alone, so a typed date it refuses is the app's to
 * check, with `props.invalid` and `error`. The clear button sends the same
 * `Picked`, with null.
 *
 * ArrowDown opens the calendar and moves focus to a day. Pointer presses in
 * the input keep the caret there for editing.
 * The calendar uses Gregorian months. Use `attached` or `detached` for
 * field status (#146).
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDatePicker from "effect/ui/kit/DatePicker";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import {
  type CalendarLookProps,
  DateConstraints,
  drawCalendar,
  unavailableDays,
} from "./Calendar.ts";
import { clearButton } from "./clearButton.ts";
import { dateMessagesOf } from "./dateMessages.ts";
import {
  attachedStatusIcon,
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { localeIn } from "./locale.ts";
import { NativeDate } from "./nativeDateTime.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import {
  type NativePicker,
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { scopeReads } from "./scope.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";

export type DateInputSize = "sm" | "md" | "lg";
export type DateInputStatusType = FieldStatusType;

// Copied from Astryx 0.7.35 `DateInput/DateInput.tsx`.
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

export const pickerButtonStyles = [
  focusOutlineStyles.focusVisible,
  styles.iconButton,
] as const;

const {
  open: _open,
  month: _month,
  locale: _locale,
  unavailable: _unavailable,
  ...pickerFields
} = KitDatePicker.DatePickerProps.fields;

/**
 * The kit's `DatePickerProps` without `open`, `month`, `locale` and
 * `unavailable`, which `dateConstraints` gives.
 */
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
  PressedClearDateInput: {},
});

const Input = Html.ref("AstryxDateInput.input", "input");

/** Clamps today, since the kit focuses no day in a grid with none in range. */
export const openingDay = ({
  value,
  today,
  min,
  max,
}: Pick<DateInputProps, "value" | "today" | "min" | "max">) => {
  const day = DateTime.removeTime;
  const from = DateTime.max(day(today), day(min ?? today));
  const clamped = DateTime.min(from, day(max ?? from));
  return value === null ? clamped : day(value);
};

export const monthOf = (props: DateInputProps) =>
  DateTime.startOf(openingDay(props), "month");

export const HeldDateInput = Html.component({
  name: "AstryxDateInput",
  props: Schema.Struct({
    ...pickerFields,
    sheet: Schema.optional(Schema.Boolean),
    tracksPresentation: Schema.optional(Schema.Boolean),
    dateConstraints: Schema.optional(DateConstraints),
  }),
  model: Schema.Struct({ open: Schema.Boolean, month: Schema.DateTimeUtc }),
  message: DateInputMessage,
  events: DateInputEvents,
  reads: {
    ...scopeReads,
    presentation: { provider: PresentationKey, optional: true },
  },
  restore: false,
}).make({
  init: ({ props }) => ({ open: false, month: monthOf(props) }),
  update: {
    PickedDateInput: ($, { date }) => $.emit(DateInputEvents.Picked({ date })),
    RequestedOpenDateInput: ($) => {
      const next = $.evolve({ open: true, month: monthOf($.props) });
      return $.props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(true))
        : next;
    },
    RequestedCloseDateInput: ($) => {
      const next = $.evolve({ open: false });
      return $.props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(false))
        : next;
    },
    RequestedMonthDateInput: ($, { month }) => $.evolve({ month }),
    PressedClearDateInput: ($) =>
      $.run(HtmlCommand.Focus.make({ ref: Input }).pipe(Command.asNoop)),
  },
  parts: (p, model) => {
    const anchorId = p.id("anchor");
    const {
      dateConstraints,
      sheet: useSheet,
      tracksPresentation: _tracksPresentation,
      ...props
    } = p.props;
    // Closed, it already shows the month it opens on: the kit's Calendar drops
    // focus when `open` and `month` change together.
    const shown = {
      ...props,
      month: model.open ? model.month : monthOf(props),
    };
    const datePicker = (
      sheet?: Component.Headless.Parts<typeof KitDrawer.Drawer>,
    ) =>
      p.child(KitDatePicker.DatePicker, {
        props: {
          ...shown,
          collisionPadding: layerGutter(p.reads.scope, props.collisionPadding),
          open: sheet === undefined && model.open,
          locale: localeIn(p.reads.scope),
          firstDayOfWeek: props.firstDayOfWeek ?? 0,
          unavailable: unavailableDays(shown, dateConstraints),
          anchor: anchorId,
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
          open: model.open,
          sheet,
          trigger:
            sheet === undefined
              ? picker.trigger
              : View.wrapPart(
                  sheet.trigger,
                  <B extends View.PartTarget<"button">>(element: B) =>
                    sheetButtonTrigger(
                      sheet.trigger,
                      picker.disabled,
                    )({ element }),
                ),
          input: p.part(picker.input, (b) => {
            const input = b.ref(Input);
            if (picker.disabled || picker.open) return input;
            return input.on(
              "keydown",
              ({ key, composing, ctrl, meta, shift }) =>
                key === "ArrowDown" && !composing && !ctrl && !meta && !shift
                  ? DateInputMessage.RequestedOpenDateInput()
                  : undefined,
              { preventDefault: true },
            );
          }),
          clear: p.part("button", (b) =>
            b
              .attr("tabindex", "-1")
              .on("click", DateInputMessage.PressedClearDateInput()),
          ),
          anchorId,
          inputId: p.id("input"),
        }),
      });
    return useSheet === true
      ? p.child(KitDrawer.Drawer, {
          props: {
            open: model.open,
            swipeDirection: "down",
            virtualKeyboard: true,
          },
          onEmit: {
            RequestedOpen: () => DateInputMessage.RequestedOpenDateInput(),
            RequestedClose: () => DateInputMessage.RequestedCloseDateInput(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
          parts: datePicker,
        })
      : datePicker();
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface DateInputLookProps
  extends
    FieldLookProps,
    Omit<
      CalendarLookProps,
      "xstyle" | "hasOutsideDays" | "hasWeekNumbers" | "hasVariableRowCount"
    > {
  /** Auto opens a calendar sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  /** Uses the browser date control on touch devices or on every device. */
  readonly nativePicker?: NativePicker | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default. */
  readonly size?: DateInputSize | undefined;
  /** The input's text while it is empty. Defaults to a localized prompt. */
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
  /** The kit's `Picked`: the date, or null when cleared. */
  readonly onEmit?:
    | {
        readonly Picked: (event: typeof DateInputEvents.Type) => M | undefined;
      }
    | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box and popover, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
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

/** The kit's `DatePicker` parts, which the date box and popover draw. */
export type DatePickerParts<M> = Parameters<
  NonNullable<Parameters<typeof KitDatePicker.DatePicker<M>>[1]["view"]>
>[0];

/**
 * Astryx's date box: the calendar button, the typed date and what follows
 * it, in the bordered box the popover lines up with, `anchor`.
 */
export const dateSegment = <M>(
  h: Html.H<M>,
  options: {
    readonly picker: DatePickerParts<M>;
    readonly anchor: string;
    readonly input: View.Input<M>;
    readonly trailing: readonly (View.Input<M> | false)[];
    readonly isOff: boolean;
    readonly theme: {
      readonly segment: string;
      readonly toggleIcon: string;
      readonly props: Readonly<Record<string, string | undefined>>;
    };
    readonly xstyle: stylex.StyleXArray<unknown>;
  },
) => {
  const { picker, isOff, theme } = options;
  const messages = dateMessagesOf(h);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), theme.segment, theme.props),
    options.xstyle,
  )
    .attr("id", options.anchor)
    .children(
      withStyleX(picker.trigger(elementOf(h, "button")), [
        pickerButtonStyles,
        isOff && styles.iconButtonDisabled,
      ])
        .on("mousedown", () => undefined, { preventDefault: "always" })
        .attr(
          "aria-label",
          picker.open ? messages.calendarClose : messages.calendarOpen,
        )
        .children(
          withThemeProps(
            Icon(h, { icon: "calendar", size: "sm", color: "secondary" }),
            theme.toggleIcon,
            { state: picker.open ? "expanded" : "collapsed" },
          ),
        ),
      options.input,
      ...options.trailing,
    );
};

/**
 * Astryx's date popover: the calendar in a popover on the date box. It stays
 * mounted while closed, so a day that has focus as the popover closes hands
 * it back to the button.
 */
export const datePopover = <M>(
  h: Html.H<M>,
  picker: DatePickerParts<M> & {
    readonly sheet?:
      | Component.Headless.Parts<typeof KitDrawer.Drawer>
      | undefined;
  },
) =>
  picker.sheet === undefined
    ? picker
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
            withThemeProps(picker.popup(elementOf(h, "div")), "popover", {}),
            [
              surfaceEdgeStyles.edgeWithFocusRing,
              popoverStyles.contentWrapper,
              popoverStyles.surface,
              POPOVER_ENTRANCE[picker.side],
            ],
          )
            .attr("aria-label", dateMessagesOf(h).dateDialog)
            .children(drawCalendar(h, picker)),
        )
    : bottomSheetView(
        h,
        {
          label: dateMessagesOf(h).dateDialog,
          props: { open: picker.open },
          height: "hug",
        },
        picker.sheet,
        () => drawCalendar(h, picker),
      );

/** The spinner and the attached status icon at the end of a field's box. */
export const fieldEnd = <M>(
  h: Html.H<M>,
  options: {
    readonly isLoading: boolean;
    readonly status: FieldStatusType | undefined;
    readonly isAttached: boolean;
  },
) => [
  options.isLoading && Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
  attachedStatusIcon(h, options.status, options.isAttached),
];

/**
 * A labelled date field with Astryx's look, over the kit's `DatePicker`:
 * the label, the description when there is one, the bordered box with the
 * calendar button and the typed date, the message box, and the calendar in
 * a popover. The field keeps whether its popover shows, so a view that draws
 * several gives each a `key`.
 */
const dateInput = <M>(
  h: Html.H<M>,
  options: DateInputOptions<M>,
  tracksPresentation?: boolean,
  useSheet = false,
) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  return HeldDateInput(h, {
    key: options.key,
    props: {
      ...props,
      disabled:
        props.disabled === true || group?.isDisabled === true || isLoading,
      required: props.required ?? isRequired,
      dateConstraints: options.dateConstraints,
      sheet: useSheet,
      tracksPresentation,
    },
    onEmit: options.onEmit,
    view: (picker) =>
      TextField(h, {
        id: "date-input",
        key: options.key,
        disabledMessage: options.disabledMessage,
        look: options,
        props: { disabled: props.disabled, invalid },
        error: options.error,
        label: elementOf(h, "label").attr("for", picker.inputId),
        inputGroup: group,
        control: ({
          member,
          status,
          isAttached,
          isDisabled,
          describedBy,
          name,
          boxXstyle,
        }) => {
          const isOff = isDisabled || isLoading;
          return [
            dateSegment(h, {
              picker,
              anchor: picker.anchorId,
              isOff,
              theme: {
                segment: "date-input",
                toggleIcon: "date-input-toggle-icon",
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
                statusBoxStyles(status, isOff),
                boxXstyle,
                options.controlXstyle,
              ],
              input: withStyleX(picker.input(member(h.input)), [
                textInputStyles.input,
                isOff && textInputStyles.inputDisabled,
              ])
                .attr("id", picker.inputId)
                .attr(
                  "placeholder",
                  options.placeholder ?? dateMessagesOf(h).datePlaceholder,
                )
                .attr("aria-label", name)
                .attr("aria-describedby", describedBy),
              trailing: [
                options.hasClear === true &&
                  props.value !== null &&
                  !isOff &&
                  !picker.readOnly &&
                  clearButton(
                    h,
                    `Clear ${options.label}`,
                    picker
                      .clear(h.button)
                      .on("click", () =>
                        options.onEmit?.Picked(
                          DateInputEvents.Picked({ date: null }),
                        ),
                      ),
                  ),
                ...fieldEnd(h, { isLoading, status, isAttached }),
              ],
            }),
            datePopover(h, picker),
          ];
        },
      }),
  });
};

const nativeDateInput = <M>(h: Html.H<M>, options: DateInputOptions<M>) => {
  const { props, inputGroup } = options;
  const size = options.size ?? inputGroup?.size ?? "md";
  const disabled =
    props.disabled === true ||
    inputGroup?.isDisabled === true ||
    options.isLoading === true;
  return NativeDate(h, {
    key: options.key,
    props: {
      ...props,
      value: props.value === null ? null : DateTime.removeTime(props.value),
      min: props.min === undefined ? undefined : DateTime.removeTime(props.min),
      max: props.max === undefined ? undefined : DateTime.removeTime(props.max),
      disabled,
      required: props.required ?? resolveOptionality(options).isRequired,
      dateConstraints: options.dateConstraints,
    },
    onEmit: options.onEmit,
    view: ({ invalid, input }) =>
      TextField(h, {
        id: "native-date",
        key: options.key,
        look: options,
        props: { disabled, invalid: invalid || props.invalid === true },
        error:
          options.error ?? (invalid ? "Choose an available date" : undefined),
        inputGroup,
        control: (field) =>
          withStyleX(input(field.control(h.input)), [
            wrapperStyles.base,
            wrapperStyles.textField,
            textInputStyles.input,
            inputRowSizeStyles[size],
            options.controlXstyle,
          ]).attr("aria-describedby", field.describedBy),
      }),
  });
};

export const DateInput = <M>(h: Html.H<M>, options: DateInputOptions<M>) => {
  const presentation = options.presentation ?? "popover";
  const { nativePicker } = options;
  if (
    presentation === "popover" &&
    (nativePicker === undefined || nativePicker === "never")
  )
    return dateInput(h, options);
  return popupPresentation(
    h,
    options.key,
    { presentation, nativePicker },
    (surface) =>
      surface === "native"
        ? nativeDateInput(h, options)
        : dateInput(h, options, true, surface === "sheet"),
  );
};
