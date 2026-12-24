// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `NumberInput`, ported from Astryx 0.7.23
 * `NumberInput/NumberInput.tsx` to an Effect UI view function over the kit's
 * `NumberField` and `Field`. The field around it, its label, description and
 * message box, is `field.ts`'s, shared with `TextInput`.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's,
 * as `effect/ui/kit/NumberField` and `effect/ui/kit/Field` document them:
 * the value, `min`, `max`, the steps, the `Intl.NumberFormat` options that
 * format and read the text, the wheel, `disabled`, `readOnly`, `name` and
 * `invalid`. The field emits the kit's `Updated` for each value the user
 * asks for, while typing and for each step, and `Committed` once the user is
 * done. The look props keep Astryx's names; `isRequired` also makes the form
 * need a value, as the kit's `required` does.
 *
 * The input is the kit's text input, which refuses a character the format
 * can't show and drops unreadable text on blur, where Astryx keeps it and
 * reports an entry error. It has no `spinbutton` role or `aria-valuenow`,
 * as the kit draws none. The steppers are the kit's `increment` and
 * `decrement` buttons, out of the tab order, which step once on a press and
 * repeat while held.
 *
 * Left out: a disabled input is natively `disabled`, as the kit makes it, so it
 * leaves the tab order, where Astryx keeps it focusable; the press feedback on
 * a stepper under touch; `statusVariant: 'tooltip'`, which hides the status
 * message behind hover and focus; use `attached` or `detached` (#146).
 */

import {
  borderVars,
  colorVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as NumberField from "effect/ui/kit/NumberField";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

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
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type NumberInputSize = "sm" | "md" | "lg";
export type NumberInputStatusType = FieldStatusType;
export type NumberInputLookStatusType = FieldLookStatusType;
export type NumberInputStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";
const PAD_BLOCK = `var(--astryx-number-input-padding, ${spacingVars["--spacing-1"]})`;
const PAD_INLINE_ALL = `var(--astryx-number-input-padding, ${spacingVars["--spacing-2"]})`;
const PAD_INLINE = `var(--astryx-number-input-padding-inline, ${PAD_INLINE_ALL})`;
const PAD_INLINE_START = `var(--astryx-number-input-padding-inline-start, ${PAD_INLINE})`;
const PAD_INLINE_END = `var(--astryx-number-input-padding-inline-end, ${PAD_INLINE})`;
const PAD_BLOCK_START = `var(--astryx-number-input-padding-block-start, ${PAD_BLOCK})`;
const PAD_BLOCK_END = `var(--astryx-number-input-padding-block-end, ${PAD_BLOCK})`;

// Copied from Astryx 0.7.23 `NumberInput/NumberInput.tsx`.
const styles = stylex.create({
  wrapper: {
    zIndex: 1,
    paddingBlockStart: PAD_BLOCK_START,
    paddingBlockEnd: PAD_BLOCK_END,
    paddingInlineStart: PAD_INLINE_START,
    paddingInlineEnd: PAD_INLINE_END,
  },
  wrapperWithNumberSteppers: {
    paddingInlineEnd: {
      default: 0,
      [COARSE]: PAD_INLINE_END,
    },
  },
  input: {
    display: "block",
    flex: 1,
    minWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    padding: 0,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-body-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})`,
      },
    },
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    outline: "none",
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
  inputDisabled: {
    cursor: "default",
  },
  units: {
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-secondary"],
    flexShrink: 0,
  },
  numberSteppers: {
    alignSelf: "stretch",
    display: {
      default: "flex",
      [COARSE]: "none",
    },
    flexDirection: "column",
    flexShrink: 0,
    width: spacingVars["--spacing-4"],
    marginBlockStart: `calc(-1 * ${PAD_BLOCK_START})`,
    marginBlockEnd: `calc(-1 * ${PAD_BLOCK_END})`,
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border-emphasized"],
    overflow: "hidden",
    borderStartEndRadius: "var(--_field-radius)",
    borderEndEndRadius: "var(--_field-radius)",
  },
  // The kit marks a stepper `aria-disabled` while the field is disabled or
  // read-only, or the value is at that stepper's bound, where Astryx's
  // `numberStepperButtonDisabled` applies.
  numberStepperButton: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minHeight: 0,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    color: {
      default: colorVars["--color-icon-secondary"],
      ':is([aria-disabled="true"])': colorVars["--color-icon-disabled"],
    },
    backgroundColor: colorVars["--color-background-surface"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    outline: "none",
  },
  decrementButton: {
    borderBlockStartWidth: borderVars["--border-width"],
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border-emphasized"],
  },
  incrementIcon: {
    transform: "rotate(180deg)",
  },
});

const BORDERS = `2 * ${borderVars["--border-width"]}`;
const LINE_ROW = `calc(${typeScaleVars["--text-body-size"]} * ${typeScaleVars["--text-body-leading"]} + ${BORDERS})`;
const IOS_LINE_ROW = `calc(max(1rem, ${typeScaleVars["--text-body-size"]}) * ${typeScaleVars["--text-body-leading"]} + ${BORDERS})`;
const STEPPER_ROW = `calc(2 * 0.75rem + ${borderVars["--border-width"]} + ${BORDERS})`;
const SM = sizeVars["--size-element-sm"];
const MD = sizeVars["--size-element-md"];
const LG = sizeVars["--size-element-lg"];

// Copied from Astryx 0.7.23 `Field/inputStyles.stylex.ts`.
const sizeStyles = stylex.create({
  sm: {
    height: {
      default: `max(${SM}, ${LINE_ROW})`,
      [COARSE]: { [IOS]: `max(${SM}, ${IOS_LINE_ROW})` },
    },
  },
  md: {
    height: {
      default: `max(${MD}, ${LINE_ROW})`,
      [COARSE]: { [IOS]: `max(${MD}, ${IOS_LINE_ROW})` },
    },
  },
  lg: {
    height: {
      default: `max(${LG}, ${LINE_ROW})`,
      [COARSE]: { [IOS]: `max(${LG}, ${IOS_LINE_ROW})` },
    },
  },
});

// Copied from Astryx 0.7.23 `Field/inputStyles.stylex.ts`: the row is at
// least the stepper column's height.
const stepperSizeStyles = stylex.create({
  sm: {
    height: {
      default: `max(${SM}, ${LINE_ROW}, ${STEPPER_ROW})`,
      [COARSE]: {
        default: `max(${SM}, ${LINE_ROW})`,
        [IOS]: `max(${SM}, ${IOS_LINE_ROW})`,
      },
    },
  },
  md: {
    height: {
      default: `max(${MD}, ${LINE_ROW}, ${STEPPER_ROW})`,
      [COARSE]: {
        default: `max(${MD}, ${LINE_ROW})`,
        [IOS]: `max(${MD}, ${IOS_LINE_ROW})`,
      },
    },
  },
  lg: {
    height: {
      default: `max(${LG}, ${LINE_ROW}, ${STEPPER_ROW})`,
      [COARSE]: {
        default: `max(${LG}, ${LINE_ROW})`,
        [IOS]: `max(${LG}, ${IOS_LINE_ROW})`,
      },
    },
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface NumberInputLookProps extends FieldLookProps {
  /** `md` by default. */
  readonly size?: NumberInputSize | undefined;
  readonly placeholder?: string | undefined;
  /** Text after the value, such as "%" or "GB". */
  readonly units?: string | undefined;
  /** Draws increment and decrement buttons at the end, on fine pointers. */
  readonly hasNumberSteppers?: boolean | undefined;
  readonly hasAutoFocus?: boolean | undefined;
  /** The native `autocomplete`. */
  readonly autoComplete?: string | undefined;
}

/** The kit's `NumberField` and `Field` options, and the text of `Field`'s error. */
export interface NumberInputBehaviorProps<M> extends Pick<
  View.Child.Options<never, NumberField.NumberFieldEvents, M>,
  "key" | "onEmit"
> {
  /** The kit's `NumberFieldProps`, `required` aside, and `Field`'s `invalid`. */
  readonly props: Omit<NumberField.NumberFieldProps, "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export type NumberInputProps<M> = NumberInputLookProps &
  NumberInputBehaviorProps<M>;

export const NumberInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: {
    rule: "kit-owns-it",
    reason: "The kit's `Updated` and `Committed` events.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `NumberField`'s and `Field`'s `props.disabled`.",
  },
  isReadOnly: { rule: "kit-owns-it", reason: "The kit's `props.readOnly`." },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  step: { rule: "kit-owns-it", reason: "The kit's `props.step`." },
  formatValue: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.format`, the `Intl.NumberFormat` options it shows and reads the text by.",
  },
  isIntegerOnly: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.format` with `maximumFractionDigits: 0`, which rounds a typed fraction to a whole number on blur.",
  },
  isWheelEnabled: {
    rule: "kit-owns-it",
    reason: "The kit's `props.allowWheelScrub`.",
  },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  onEntryErrorChange: {
    rule: "kit-owns-it",
    reason:
      "The kit refuses a character the format can't show and drops unreadable text on blur, so no entry error arises.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason: "No entry error arises; see `onEntryErrorChange`.",
  },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The kit's input handles the keys; `Committed` reports a commit.",
  },
  onEnter: {
    rule: "kit-owns-it",
    reason: "A form's submit handles Enter.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` keeps focus; `Committed` reports a blur.",
  },
  onBlur: {
    rule: "kit-owns-it",
    reason: "The kit's `Committed` reports a blur.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  labelIcon: {
    rule: "out-of-scope",
    reason: "The icon before the label, which no caller in the app shows.",
  },
  startIcon: {
    rule: "out-of-scope",
    reason: "The icon inside the field, before the value.",
  },
  hasClear: {
    rule: "out-of-scope",
    reason: "The button inside the field that clears it.",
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

const flag = (on: boolean) => (on ? "" : undefined);

/** Astryx's `numberInput:stepperDown` glyph at `xsm`, turned over for up. */
const StepperIcon = <M>(h: Html.H<M>, isUp: boolean) =>
  Icon(h, {
    icon: "numberInput:stepperDown",
    size: "xsm",
    xstyle: isUp && styles.incrementIcon,
  });

/**
 * Settles the typed text on Enter, as Astryx does, so the field shows the
 * number the form posts. The kit settles it only on blur, and has no message
 * for it, so this sends the input a `blur` that leaves focus where it is.
 */
const SettleOnEnter = Mount.makeStream(
  "NumberInput.SettleOnEnter",
  {},
  (input: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const onKeyDown = ({ key, isComposing }: KeyboardEvent) => {
            if (key === "Enter" && !isComposing)
              input.dispatchEvent(new FocusEvent("blur"));
          };
          input.addEventListener("keydown", onKeyDown);
          return onKeyDown;
        }),
        (onKeyDown) =>
          Effect.sync(() => {
            input.removeEventListener("keydown", onKeyDown);
          }),
      ),
    ),
);

/**
 * A labelled number field with Astryx's look, over the kit's `NumberField`.
 * Draws the label, the description when there is one, the bordered input
 * with its units and steppers, and the message box; the kit keeps the text
 * being typed, so a view that draws several gives each a `key`.
 */
export const NumberInput = <M>(h: Html.H<M>, props: NumberInputProps<M>) => {
  const inputSize = props.size ?? props.inputGroup?.size ?? "md";
  const hasNumberSteppers = props.hasNumberSteppers === true;
  const { invalid: _invalid, ...kitProps } = props.props;
  const isReadOnly = kitProps.readOnly === true;
  return TextField(h, {
    id: "number-input",
    key: props.key,
    look: props,
    props: props.props,
    error: props.error,
    inputGroup: props.inputGroup,
    control: ({
      control,
      status,
      isAttached,
      isDisabled,
      isRequired,
      describedBy,
      name,
      boxXstyle,
    }) =>
      NumberField.NumberField(h, {
        props: { ...kitProps, disabled: isDisabled, required: isRequired },
        onEmit: props.onEmit,
        view: (field) =>
          field
            .root(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "number-input", {
                  size: inputSize,
                  status,
                  disabled: isDisabled ? "disabled" : undefined,
                  readonly: isReadOnly ? "readonly" : undefined,
                }),
                [
                  wrapperStyles.base,
                  wrapperStyles.textField,
                  styles.wrapper,
                  hasNumberSteppers && styles.wrapperWithNumberSteppers,
                  hasNumberSteppers
                    ? stepperSizeStyles[inputSize]
                    : sizeStyles[inputSize],
                  isDisabled && wrapperStyles.disabled,
                  status !== undefined && statusBorderStyles[status],
                  status !== undefined &&
                    !isDisabled &&
                    statusHoverShadowStyles[status],
                  boxXstyle,
                  props.controlXstyle,
                ],
              ),
            )
            .children(
              field.input(
                control(
                  withStyleX(h.input, [
                    styles.input,
                    isDisabled && styles.inputDisabled,
                  ])
                    .attr("placeholder", props.placeholder)
                    .attr("autocomplete", props.autoComplete)
                    .attr("autofocus", flag(props.hasAutoFocus === true))
                    .attr("data-autofocus", flag(props.hasAutoFocus === true))
                    .attr("aria-required", isRequired ? "true" : undefined)
                    .attr("aria-label", name)
                    .attr("aria-describedby", describedBy)
                    .onMount(SettleOnEnter()),
                ),
              ),
              props.units !== undefined &&
                withStyleX(elementOf(h, "span"), styles.units).children(
                  props.units,
                ),
              status !== undefined &&
                isAttached &&
                withThemeProps(
                  Icon(h, { icon: status, size: "md", color: status }),
                  "input-status-icon",
                  { size: "md", status },
                ),
              hasNumberSteppers &&
                withStyleX(elementOf(h, "div"), styles.numberSteppers).children(
                  withThemeProps(
                    field.increment({
                      element: withStyleX(elementOf(h, "button"), [
                        styles.numberStepperButton,
                        interactionOverlayStyles.backgroundImage,
                      ]).attr("aria-label", `Increment ${props.label}`),
                    }),
                    "number-input-stepper",
                    { direction: "increment" },
                  ).children(StepperIcon(h, true)),
                  withThemeProps(
                    field.decrement({
                      element: withStyleX(elementOf(h, "button"), [
                        styles.numberStepperButton,
                        interactionOverlayStyles.backgroundImage,
                        styles.decrementButton,
                      ]).attr("aria-label", `Decrement ${props.label}`),
                    }),
                    "number-input-stepper",
                    { direction: "decrement" },
                  ).children(StepperIcon(h, false)),
                ),
            ),
      }),
  });
};
