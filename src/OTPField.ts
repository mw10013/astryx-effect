/**
 * A one-time code field: the kit's `OTPField` inside its `Field`. Astryx has
 * no code field, so its look comes from `TextInput`: each slot is a square of
 * `TextInput`'s box, with its height, border, radius, focus ring, hover,
 * status border and text, and the label, description and message are
 * `field.ts`'s.
 *
 * The behavior is the kit's, as `effect/ui/kit/OTPField` and
 * `effect/ui/kit/Field` document it.
 *
 * The message box draws apart from the slots, as under Astryx's other fields
 * of several controls. An attached box is tucked under its control, and would
 * show between the slots.
 */

import { sizeVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as KitOTPField from "effect/ui/kit/OTPField";
import type * as View from "effect/ui/View";

import {
  type FieldLookProps,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import {
  inputRowSizeStyles,
  type TextInputSize,
  textInputStyles,
} from "./TextInput.ts";

const styles = stylex.create({
  slots: {
    display: "flex",
    gap: spacingVars["--spacing-2"],
  },
  slot: {
    flex: "none",
    paddingBlock: 0,
    paddingInline: 0,
    textAlign: "center",
    fontVariantNumeric: "tabular-nums",
  },
});

const slotWidthStyles = stylex.create({
  sm: { width: sizeVars["--size-element-sm"] },
  md: { width: sizeVars["--size-element-md"] },
  lg: { width: sizeVars["--size-element-lg"] },
});

/** The props that draw the field, with the names `TextInput` gives them. */
export interface OTPFieldLookProps extends Omit<
  FieldLookProps,
  "statusVariant" | "controlXstyle"
> {
  /** `md` by default. */
  readonly size?: TextInputSize | undefined;
  /** Focuses the first slot when the page loads. */
  readonly hasAutoFocus?: boolean | undefined;
}

/** The kit's `OTPField` and `Field` options, and the text of `Field`'s error. */
export interface OTPFieldBehaviorProps<M> extends Pick<
  View.Child.Options<KitOTPField.OTPFieldProps, KitOTPField.OTPFieldEvents, M>,
  "key" | "onEmit"
> {
  /** `OTPField`'s props, whose `required` is `isRequired`, and `Field`'s `invalid`. */
  readonly props: Omit<KitOTPField.OTPFieldProps, "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type OTPFieldProps<M> = OTPFieldLookProps & OTPFieldBehaviorProps<M>;

/** A labelled one-time code field with Astryx's look: a box for each character. */
export const OTPField = <M>(h: Html.H<M>, props: OTPFieldProps<M>) => {
  const size = props.size ?? "md";
  const { invalid, ...otpProps } = props.props;
  return TextField(h, {
    id: "otp-field",
    key: props.key,
    look: { ...props, statusVariant: "detached" },
    props: { disabled: otpProps.disabled, invalid },
    error: props.error,
    isGroup: true,
    control: ({ group, member, status, isDisabled, isRequired, describedBy }) =>
      KitOTPField.OTPField(h, {
        props: { ...otpProps, disabled: isDisabled, required: isRequired },
        onEmit: props.onEmit,
        view: (otpField) =>
          otpField
            .root(
              withStyleX(
                withThemeProps(group(elementOf(h, "div")), "otp-field", {
                  size,
                  status,
                }),
                styles.slots,
              ),
            )
            .children(
              Array.from({ length: otpField.length }, (_, index) =>
                otpField.input({
                  element: withStyleX(
                    member(h.input.attr("aria-describedby", describedBy)),
                    [
                      textInputStyles.input,
                      wrapperStyles.base,
                      wrapperStyles.textField,
                      inputRowSizeStyles[size],
                      slotWidthStyles[size],
                      styles.slot,
                      isDisabled && [
                        textInputStyles.inputDisabled,
                        wrapperStyles.disabled,
                      ],
                      statusBoxStyles(status, isDisabled),
                    ],
                  ).attr(
                    "autofocus",
                    index === 0 && props.hasAutoFocus === true ? "" : undefined,
                  ),
                  index,
                }),
              ),
            ),
      }),
  });
};
