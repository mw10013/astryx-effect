// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TimeInput`, its typed field for a fine pointer: the kit's
 * `TimeField` inside `fieldParts.ts`'s field, with the look of Astryx 0.7.35
 * `TimeInput/TimeInput.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/TimeField` documents it. It
 * commits any valid time typed, so a rule such as opening hours is the app's:
 * check the time and set `props.invalid` and `error`. The clear button sends
 * the same `Committed`, with null.
 *
 * Use `attached` or `detached` for field status (#146).
 */

import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { Button } from "./Button.ts";
import { clearButton } from "./clearButton.ts";
import { makeClearFocus } from "./clearFocus.ts";
import { fieldEnd } from "./DateInput.ts";
import { dateMessagesOf } from "./dateMessages.ts";
import {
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
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE, localeIn, localeOf } from "./locale.ts";
import { nativeTime } from "./nativeDateTime.ts";
import {
  type NativePicker,
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { scopeReads } from "./scope.ts";
import { Spinner } from "./Spinner.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type TimeInputSize = "sm" | "md" | "lg";
export type TimeInputStatusType = FieldStatusType;

// Copied from Astryx 0.7.35 `TimeInput/TimeInput.tsx`; its `input` is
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

/** The props that draw the field, with Astryx's names and values. */
export interface TimeInputLookProps extends FieldLookProps {
  /** Auto opens a time sheet on compact touch screens. The default is the typed field. */
  readonly presentation?: Presentation | undefined;
  /** Uses the browser time control on touch devices or on every device. */
  readonly nativePicker?: NativePicker | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default. */
  readonly size?: TimeInputSize | undefined;
  /** The input's text while it is empty. Defaults to a localized prompt. */
  readonly placeholder?: string | undefined;
  readonly hasAutoFocus?: boolean | undefined;
  /** The button that clears a value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which disables it. */
  readonly isLoading?: boolean | undefined;
}

export interface TimeInputOptions<M> extends TimeInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `locale` aside, and `Field`'s `invalid`. */
  readonly props: Omit<KitTimeField.TimeFieldProps, "locale"> & {
    readonly invalid?: boolean | undefined;
  };
  /** The kit's `Committed`: the time, or null when cleared. */
  readonly onEmit?:
    | {
        readonly Committed: (
          event: KitTimeField.TimeFieldEvents,
        ) => M | undefined;
      }
    | undefined;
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
  min: {
    rule: "kit-owns-it",
    reason:
      "The kit commits any valid time; the app checks it and sets `props.invalid` and `error`.",
  },
  max: { rule: "kit-owns-it", reason: "The app's check; see `min`." },
  increment: {
    rule: "kit-owns-it",
    reason: "The kit's `TimeField` has no arrow stepping.",
  },
  hasSeconds: { rule: "kit-owns-it", reason: "The kit's `props.seconds`." },
  hourFormat: {
    rule: "kit-owns-it",
    reason: "The kit's `props.hourCycle`, `h12` for `12h` and `h23` for `24h`.",
  },
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason:
      "Text the kit's `TimeField` can't read reverts, so no entry error arises.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "No entry error arises; see `onEntryErrorChange`.",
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
    readonly anchor?: string | undefined;
    readonly renderClock?:
      | ((icon: View.Content<M>) => View.Input<M>)
      | undefined;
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
  const icon =
    options.theme.clockIcon === undefined
      ? clock
      : withThemeProps(clock, options.theme.clockIcon, {});
  return withStyleX(
    withThemeProps(
      elementOf(h, "div").attr("id", options.anchor),
      options.theme.segment,
      options.theme.props,
    ),
    options.xstyle,
  ).children(
    withStyleX(elementOf(h, "div"), styles.icon).children(
      options.renderClock === undefined ? icon : options.renderClock(icon),
    ),
    options.input,
    ...options.trailing,
  );
};

const TimeInputFocus = makeClearFocus("AstryxTimeInput");

export const sheetTimeLabel = (
  locale: string,
  time: KitTimeField.TimeOfDay,
  {
    hourCycle,
    seconds,
  }: Pick<KitTimeField.TimeFieldProps, "hourCycle" | "seconds">,
) =>
  locale === LOCALE
    ? time
    : KitTimeField.formatTimeOfDay(time, { locale, hourCycle, seconds });

/**
 * A labelled time field with Astryx's look, over the kit's `TimeField`: the
 * label, the description when there is one, the bordered box with the clock
 * glyph and the typed time, and the message box. The kit keeps the text being
 * typed, so a view that draws several gives each a `key`.
 */
const typedTimeInput = <M>(h: Html.H<M>, options: TimeInputOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  const placeholder = options.placeholder ?? dateMessagesOf(h).timePlaceholder;
  return TimeInputFocus(h, {
    key: options.key,
    view: (focus) =>
      KitTimeField.TimeField(h, {
        props: {
          ...props,
          disabled:
            props.disabled === true || group?.isDisabled === true || isLoading,
          required: props.required ?? isRequired,
          locale: localeOf(h),
        },
        onEmit: options.onEmit,
        view: (time) =>
          TextField(h, {
            id: "time-input",
            key: options.key,
            disabledMessage: options.disabledMessage,
            look: options,
            props: { disabled: props.disabled, invalid },
            error: options.error,
            inputGroup: group,
            control: ({
              control,
              status,
              isAttached,
              isDisabled,
              isFocused,
              describedBy,
              name,
              boxXstyle,
            }) => {
              const isOff = isDisabled || isLoading;
              return timeSegment(h, {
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
                  statusBoxStyles(status, isOff),
                  boxXstyle,
                  options.controlXstyle,
                ],
                input: withStyleX(focus.target(time.input(control(h.input))), [
                  textInputStyles.input,
                  isOff && textInputStyles.inputDisabled,
                ])
                  .attr(
                    "autofocus",
                    options.hasAutoFocus === true && !isOff ? "" : undefined,
                  )
                  .attr("placeholder", isFocused ? time.pattern : placeholder)
                  .attr("aria-label", name)
                  .attr("aria-describedby", describedBy),
                trailing: [
                  isLoading &&
                    Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
                  options.hasClear === true &&
                    props.value !== null &&
                    !isOff &&
                    !time.readOnly &&
                    clearButton(
                      h,
                      `Clear ${options.label}`,
                      focus
                        .clear(h.button)
                        .attr("type", "button")
                        .attr("tabindex", "-1")
                        .on("click", () =>
                          options.onEmit?.Committed(
                            KitTimeField.TimeFieldEvents.Committed({
                              time: null,
                            }),
                          ),
                        ),
                    ),
                  ...fieldEnd(h, { isLoading: false, status, isAttached }),
                ],
              });
            },
          }),
      }),
  });
};

const SheetTimeMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  Changed: { time: KitTimeField.TimeFieldProps.fields.value },
  Accepted: {},
  FocusedFormControl: {},
});
const SheetTimeTrigger = Html.ref("AstryxTimeSheet.trigger", "button");

const SheetTime = Html.component({
  name: "AstryxTimeSheet",
  props: KitTimeField.TimeFieldProps,
  model: Schema.Struct({
    open: Schema.Boolean,
    draft: KitTimeField.TimeFieldProps.fields.value,
  }),
  message: SheetTimeMessage,
  events: KitTimeField.TimeFieldEvents,
  reads: {
    ...scopeReads,
    presentation: { provider: PresentationKey, optional: true },
  },
  restore: false,
}).make({
  init: ({ props }) => ({ open: false, draft: props.value }),
  update: {
    Opened: ($) =>
      $.set({ open: true, draft: $.props.value }).send(
        PresentationKey,
        presentationOpenChanged(true),
      ),
    Closed: ($) =>
      $.evolve({ open: false }).send(
        PresentationKey,
        presentationOpenChanged(false),
      ),
    Changed: ($, { time }) => $.evolve({ draft: time }),
    Accepted: ($) => {
      const time = $.model.draft;
      const next = $.evolve({ open: false }).send(
        PresentationKey,
        presentationOpenChanged(false),
      );
      return time === $.props.value
        ? next
        : next.emit(KitTimeField.TimeFieldEvents.Committed({ time }));
    },
    FocusedFormControl: ($) =>
      $.run(
        HtmlCommand.Focus.make({ ref: SheetTimeTrigger }).pipe(Command.asNoop),
      ),
  },
  parts: (p, { open, draft }) =>
    p.child(KitDrawer.Drawer, {
      props: { open, swipeDirection: "down", virtualKeyboard: true },
      onEmit: {
        RequestedOpen: () => SheetTimeMessage.Opened(),
        RequestedClose: () => SheetTimeMessage.Closed(),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      parts: (sheet) =>
        p.child(KitTimeField.TimeField, {
          props: {
            ...p.props,
            value: draft,
            name: undefined,
            form: "",
            required: false,
            locale: localeIn(p.reads.scope),
          },
          onEmit: {
            Committed: ({ time }) => SheetTimeMessage.Changed({ time }),
          },
          parts: (time) => ({
            open,
            sheet,
            time,
            trigger: p.part(sheet.trigger, (b) => b.ref(SheetTimeTrigger)),
            formControl: p.part("input", (b) =>
              b.on("focus", SheetTimeMessage.FocusedFormControl()),
            ),
            done: p.part("button", (b) =>
              b.attr("type", "button").on("click", SheetTimeMessage.Accepted()),
            ),
          }),
        }),
    }),
});

const alternateTimeInput = <M>(
  h: Html.H<M>,
  options: TimeInputOptions<M>,
  native: boolean,
) => {
  const { props, inputGroup } = options;
  const size = options.size ?? inputGroup?.size ?? "md";
  const disabled =
    props.disabled === true ||
    inputGroup?.isDisabled === true ||
    options.isLoading === true;
  const required = props.required ?? resolveOptionality(options).isRequired;
  const inputStyle = [
    wrapperStyles.base,
    wrapperStyles.textField,
    textInputStyles.input,
    inputRowSizeStyles[size],
    options.controlXstyle,
  ];
  return TextField(h, {
    id: "time-input",
    key: options.key,
    look: options,
    props: { disabled, invalid: props.invalid },
    error: options.error,
    inputGroup,
    control: (field) =>
      native
        ? withStyleX(
            field.control(
              nativeTime(
                h,
                { ...props, disabled, required },
                options.onEmit?.Committed,
              ),
            ),
            inputStyle,
          ).attr("aria-describedby", field.describedBy)
        : SheetTime(h, {
            props: { ...props, disabled, required },
            onEmit: options.onEmit,
            view: ({ open, sheet, trigger, formControl, time, done }) =>
              h.div.children(
                withStyleX(
                  sheetButtonTrigger(
                    trigger,
                    disabled || props.readOnly === true,
                  )({
                    element: field.member(
                      h.button.attrs({
                        "aria-label": field.name ?? options.label,
                        "aria-describedby": field.describedBy,
                      }),
                    ),
                  }),
                  inputStyle,
                ).children(
                  props.value === null
                    ? (options.placeholder ?? dateMessagesOf(h).timePlaceholder)
                    : sheetTimeLabel(localeOf(h), props.value, props),
                ),
                (props.name !== undefined || required) &&
                  withStyleX(
                    formControl(h.input)
                      .attrs({
                        type: "text",
                        "aria-hidden": "true",
                        tabindex: "-1",
                        required: required ? "" : undefined,
                        name: props.name,
                        form: props.form,
                        readonly: props.readOnly === true ? "" : undefined,
                      })
                      .disabled(disabled)
                      .value(props.value ?? ""),
                    visuallyHiddenStyles.visuallyHidden,
                  ),
                bottomSheetView(
                  h,
                  { label: options.label, props: { open }, height: "hug" },
                  sheet,
                  () =>
                    h.div.children(
                      withStyleX(
                        sheet.initialFocus(time.input(h.input)),
                        inputStyle,
                      ).attrs({
                        "aria-label": options.label,
                        placeholder: time.pattern,
                      }),
                      Button(h, { label: "Done", element: done(h.button) }),
                    ),
                ),
              ),
          }),
  });
};

export const TimeInput = <M>(h: Html.H<M>, options: TimeInputOptions<M>) => {
  const presentation = options.presentation ?? "popover";
  const { nativePicker } = options;
  if (
    presentation === "popover" &&
    (nativePicker === undefined || nativePicker === "never")
  )
    return typedTimeInput(h, options);
  return popupPresentation(
    h,
    options.key,
    { presentation, nativePicker },
    (surface) =>
      surface === "popover"
        ? typedTimeInput(h, options)
        : alternateTimeInput(h, options, surface === "native"),
  );
};
