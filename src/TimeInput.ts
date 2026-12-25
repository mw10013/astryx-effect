// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TimeInput`, its typed field for a fine pointer: the kit's
 * `TimeField` inside `field.ts`'s field, with the look of Astryx 0.7.35
 * `TimeInput/TimeInput.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/TimeField` documents it. It
 * commits any valid time typed, so a rule such as opening hours is the app's:
 * check the time and set `props.invalid` and `error`. The clear button sends
 * the same `Committed`, with null.
 *
 * Left out: the bottom sheet and the native picker under a finger;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitTimeField from "effect/ui/kit/TimeField";
import type * as View from "effect/ui/View";

import { makeClearFocus } from "./clearFocus.ts";
import { clearButton, fieldEnd } from "./DateInput.ts";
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
  /** `md` by default. */
  readonly size?: TimeInputSize | undefined;
  /** The input's text while it is empty; "Select a time" by default. */
  readonly placeholder?: string | undefined;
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

const TimeInputFocus = makeClearFocus("AstryxTimeInput");

/**
 * A labelled time field with Astryx's look, over the kit's `TimeField`: the
 * label, the description when there is one, the bordered box with the clock
 * glyph and the typed time, and the message box. The kit keeps the text being
 * typed, so a view that draws several gives each a `key`.
 */
export const TimeInput = <M>(h: Html.H<M>, options: TimeInputOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  const placeholder = options.placeholder ?? "Select a time";
  return TimeInputFocus(h, {
    key: options.key,
    view: (focus) =>
      KitTimeField.TimeField(h, {
        props: {
          ...props,
          disabled:
            props.disabled === true || group?.isDisabled === true || isLoading,
          required: props.required ?? isRequired,
          locale: LOCALE,
        },
        onEmit: options.onEmit,
        view: (time) =>
          TextField(h, {
            id: "time-input",
            key: options.key,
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
                  status !== undefined && statusBorderStyles[status],
                  status !== undefined &&
                    !isOff &&
                    statusHoverShadowStyles[status],
                  boxXstyle,
                  options.controlXstyle,
                ],
                input: withStyleX(focus.target(time.input(control(h.input))), [
                  textInputStyles.input,
                  isOff && textInputStyles.inputDisabled,
                ])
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
