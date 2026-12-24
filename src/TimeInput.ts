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
 * ArrowUp and ArrowDown step the value by `increment` minutes, wrapping at
 * midnight, drop typed text, and refuse a step past `min` or `max`, as
 * Astryx's do. A typed time outside them commits nothing and reverts, as text
 * the kit can't read does on blur, where Astryx keeps it and reports an entry
 * error.
 *
 * Left out: the bottom sheet and the native picker under a finger;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
 */

import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { clearButton, fieldEnd, focusOnClear } from "./DateInput.ts";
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
import { Spinner } from "./Spinner.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";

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
 * The typed text an arrow step dropped, and the edit replacing it, held until
 * the kit has that edit. The kit's `TimeField` keeps typed text until Enter or
 * blur and takes no request to drop it, so the port hides it, and ignores its
 * commit, until an edit replaces it.
 */
export const DroppedText = Schema.Struct({
  text: Schema.String,
  edit: Schema.NullOr(Schema.String),
});
type DroppedText = typeof DroppedText.Type;

const TimeInputMessage = UiSchema.TaggedEnum({
  CommittedTimeInput: { time: Schema.NullOr(TimeOfDay) },
  SteppedTimeInput: { up: Schema.Boolean, text: Schema.String },
  AppliedEditTimeInput: {},
  EditedTimeInput: { value: Schema.String },
  ClearedTimeInput: {},
  FocusedTimeInput: {},
  BlurredTimeInput: {},
});

const HeldProps = Schema.Struct({
  ...TimeInputProps.fields,
  min: Schema.optional(TimeOfDay),
  max: Schema.optional(TimeOfDay),
  increment: Schema.optional(Schema.Number),
});
type HeldProps = typeof HeldProps.Type;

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
export const stepTime = (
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
export const stepKey = (key: Html.KeyPayload): boolean | undefined =>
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
  EditedText: { value: Schema.String },
});
const TimeEditsEvents = UiSchema.TaggedEnum({
  Edited: { value: Schema.String },
});

/**
 * Tells of each edit of the time input before the kit's `TimeField` renders
 * it: an element's handlers run from the deepest component out, so it goes
 * inside the `TimeField`. Its part is `edits`, for the input.
 */
export const TimeEdits = Html.component({
  name: "AstryxTimeEdits",
  model: Schema.Struct({}),
  message: TimeEditsMessage,
  events: TimeEditsEvents,
  restore: false,
}).make({
  init: () => ({}),
  update: {
    EditedText: ($, { value }) => $.emit(TimeEditsEvents.Edited({ value })),
  },
  parts: (p) => ({
    edits: p.part("input", (b) =>
      b.on("input", ({ value }) => TimeEditsMessage.EditedText({ value })),
    ),
  }),
});

/**
 * The text the time input shows: what was typed, or the time in place of text
 * a step dropped. Showing anything but an edit just made rewrites the input
 * and can move the caret.
 */
export const timeText = (
  field: { readonly value: TimeOfDay | null; readonly inputValue: string },
  dropped: DroppedText | null,
  props: Pick<TimeInputProps, "hourCycle" | "seconds">,
) => {
  if (dropped === null || field.inputValue !== dropped.text) {
    return field.inputValue;
  }
  if (dropped.edit !== null) return dropped.edit;
  if (field.value === null) return "";
  return KitTimeField.formatTimeOfDay(field.value, {
    locale: LOCALE,
    hourCycle: props.hourCycle,
    seconds: props.seconds,
  });
};

const TimeBox = Html.ref("AstryxTimeInput", "input");

/**
 * The kit's `TimeField`, with whether its input has focus, for Astryx's hint,
 * and the text a step dropped in its Model. It passes `Committed` on when the
 * time is in range and its text was not dropped, and steps the value with the
 * arrows. Its parts are the kit's, its `input` with the arrows and focus,
 * `edits` from `TimeEdits`, and `clear`.
 */
const HeldTimeInput = Html.component({
  name: "AstryxTimeInput",
  props: HeldProps,
  model: Schema.Struct({
    focused: Schema.Boolean,
    dropped: Schema.NullOr(DroppedText),
  }),
  message: TimeInputMessage,
  events: TimeInputEvents,
  restore: false,
}).make({
  init: () => ({ focused: false, dropped: null }),
  update: {
    CommittedTimeInput: ($, { time }) => {
      const next = $.evolve({ dropped: null });
      return $.model.dropped?.edit === null ||
        (time !== null && !isTimeInRange(time, $.props))
        ? next
        : next.emit(TimeInputEvents.Committed({ time }));
    },
    SteppedTimeInput: ($, { up, text }) => {
      const time = stepTime(
        $.props.value ?? $.props.now ?? $.props.min ?? TimeOfDay.make("00:00"),
        up,
        $.props,
      );
      if (time === undefined) return $.model;
      const next = $.evolve({ dropped: { text, edit: null } });
      return time === $.props.value
        ? next
        : next.emit(TimeInputEvents.Committed({ time }));
    },
    EditedTimeInput: ($, { value }) =>
      $.model.dropped === null
        ? $.model
        : $.evolve({ dropped: { text: $.model.dropped.text, edit: value } }),
    AppliedEditTimeInput: ($) =>
      $.model.dropped === null ? $.model : $.evolve({ dropped: null }),
    ClearedTimeInput: ($) =>
      $.emit(TimeInputEvents.Committed({ time: null })).run(
        focusOnClear(TimeBox),
      ),
    FocusedTimeInput: ($) => $.evolve({ focused: true }),
    BlurredTimeInput: ($) => $.evolve({ focused: false, dropped: null }),
  },
  parts: (p, model) => {
    const locked = p.props.disabled === true || p.props.readOnly === true;
    return p.child(KitTimeField.TimeField, {
      props: {
        value: p.props.value,
        hourCycle: p.props.hourCycle,
        seconds: p.props.seconds,
        name: p.props.name,
        form: p.props.form,
        disabled: p.props.disabled,
        readOnly: p.props.readOnly,
        required: p.props.required,
        locale: LOCALE,
      },
      onEmit: {
        Committed: ({ time }) => TimeInputMessage.CommittedTimeInput({ time }),
      },
      parts: (field) => {
        const inputValue = timeText(field, model.dropped, p.props);
        return p.child(TimeEdits, {
          onEmit: {
            Edited: ({ value }) => TimeInputMessage.EditedTimeInput({ value }),
          },
          parts: ({ edits }) => ({
            ...field,
            inputValue,
            focused: model.focused,
            edits,
            input: p.part(field.input, (b) =>
              b
                .ref(TimeBox)
                .value(inputValue)
                .on("input", () => TimeInputMessage.AppliedEditTimeInput())
                .on("focus", () => TimeInputMessage.FocusedTimeInput())
                .on("blur", () => TimeInputMessage.BlurredTimeInput())
                .on(
                  "keydown",
                  (key) => {
                    const up = locked ? undefined : stepKey(key);
                    return up === undefined
                      ? undefined
                      : TimeInputMessage.SteppedTimeInput({
                          up,
                          text: field.inputValue,
                        });
                  },
                  { preventDefault: true },
                ),
            ),
            clear: p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", () => TimeInputMessage.ClearedTimeInput()),
            ),
          }),
        });
      },
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldTimeInput<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface TimeInputLookProps extends FieldLookProps {
  /** `md` by default. */
  readonly size?: TimeInputSize | undefined;
  /** The input's text while it is empty; "Select a time" by default. */
  readonly placeholder?: string | undefined;
  /** The button that clears a value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which disables it. */
  readonly isLoading?: boolean | undefined;
  /** The earliest time a step or a typed time may reach. */
  readonly min?: TimeOfDay | undefined;
  /** The latest time a step or a typed time may reach. */
  readonly max?: TimeOfDay | undefined;
  /** The minutes ArrowUp adds and ArrowDown takes away; 1 by default. */
  readonly increment?: number | undefined;
}

export interface TimeInputOptions<M> extends TimeInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `locale` aside, `now`, and `Field`'s `invalid`. */
  readonly props: TimeInputProps & { readonly invalid?: boolean | undefined };
  /** `Committed`: the time, or null when cleared. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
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
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason:
      "Text the kit's `TimeField` can't read, or a time out of range, reverts, so no entry error arises.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "No entry error arises; see `onEntryErrorChange`.",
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
      disabled:
        props.disabled === true || group?.isDisabled === true || isLoading,
      required: props.required ?? isRequired,
    },
    onEmit: options.onEmit,
    view: (time) => {
      const hint =
        time.focused && time.inputValue === "" && !time.disabled
          ? timeHint(time.pattern)
          : placeholder;
      return TextField(h, {
        id: "time-input",
        look: options,
        props: { disabled: props.disabled, invalid },
        error: options.error,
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
              status !== undefined && statusBorderStyles[status],
              status !== undefined && !isOff && statusHoverShadowStyles[status],
              boxXstyle,
              options.controlXstyle,
            ],
            input: withStyleX(time.input(time.edits(control(h.input))), [
              textInputStyles.input,
              isOff && textInputStyles.inputDisabled,
            ])
              .attr("placeholder", hint)
              .attr("autocomplete", "off")
              .attr("aria-label", name)
              .attr("aria-describedby", describedBy),
            trailing: [
              isLoading &&
                Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
              options.hasClear === true &&
                props.value !== null &&
                !isOff &&
                clearButton(
                  h,
                  `Clear ${options.label}`,
                  time.clear(elementOf(h, "button")),
                ),
              ...fieldEnd(h, { isLoading: false, status, isAttached }),
            ],
          });
        },
      });
    },
  });
};
