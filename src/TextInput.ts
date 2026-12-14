// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TextInput`, ported from Astryx 0.7.23 `TextInput/TextInput.tsx`
 * to an Effect UI view function over the kit's `Field` and `Input`. The
 * field around it, its label, description and message box, is `field.ts`'s,
 * shared with `TextArea`.
 *
 * The behavior props, `key`, `props`, `onUpdate`, `error` and `element`,
 * are the kit's, as `effect/ui/kit/Field` and `effect/ui/kit/Input` document
 * them. The look props keep Astryx's names. `Input` shows `props.value` and
 * sends `onUpdate` on every edit.
 *
 * Unlike Astryx's, a disabled input is natively `disabled`, as the kit's
 * `Input` makes it, so it leaves the tab order; Astryx keeps it focusable
 * with `aria-disabled`, and its focus ring for that case is left out.
 *
 * Left out: `statusVariant: 'tooltip'`, which hides the status message behind
 * hover and focus; use `attached` or `detached` (#146).
 */

import {
  borderVars,
  colorVars,
  sizeVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as Input from "effect/ui/kit/Input";

import {
  type FieldControl,
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
  resolveOptionality,
  statusBorderStyles,
  statusHoverShadowStyles,
  type TextEntryLookProps,
  TextField,
  withTextEntry,
  wrapperStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import {
  INPUT_GROUP_ITEM,
  type InputGroupMember,
  inputGroupMemberStyles,
} from "./inputGroupMember.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type TextInputType =
  | "text"
  | "password"
  | "email"
  | "search"
  | "tel"
  | "url";
export type TextInputSize = "sm" | "md" | "lg";
export type TextInputStatusType = FieldStatusType;
export type TextInputLookStatusType = FieldLookStatusType;
export type TextInputStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.23 `TextInput/TextInput.tsx`; `DateInput`'s input
// is the same.
export const textInputStyles = stylex.create({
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
});

const rowHeight = (size: string, fontSize: string) =>
  `max(${size}, calc(${fontSize} * ${typeScaleVars["--text-body-leading"]} + 2 * ${borderVars["--border-width"]}))`;
const IOS_FONT = `max(1rem, ${typeScaleVars["--text-body-size"]})`;

// Copied from Astryx 0.7.23 `Field/inputStyles.stylex.ts`: its
// `inputRowSizeStyles`.
export const inputRowSizeStyles = stylex.create({
  sm: {
    height: {
      default: rowHeight(
        sizeVars["--size-element-sm"],
        typeScaleVars["--text-body-size"],
      ),
      [COARSE]: { [IOS]: rowHeight(sizeVars["--size-element-sm"], IOS_FONT) },
    },
  },
  md: {
    height: {
      default: rowHeight(
        sizeVars["--size-element-md"],
        typeScaleVars["--text-body-size"],
      ),
      [COARSE]: { [IOS]: rowHeight(sizeVars["--size-element-md"], IOS_FONT) },
    },
  },
  lg: {
    height: {
      default: rowHeight(
        sizeVars["--size-element-lg"],
        typeScaleVars["--text-body-size"],
      ),
      [COARSE]: { [IOS]: rowHeight(sizeVars["--size-element-lg"], IOS_FONT) },
    },
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface TextInputLookProps extends FieldLookProps, TextEntryLookProps {
  /** The native `type`, `text` by default. */
  readonly type?: TextInputType | undefined;
  /** `md` by default. */
  readonly size?: TextInputSize | undefined;
  /** Sets the native `readonly`: shown at full opacity, not editable. */
  readonly isReadOnly?: boolean | undefined;
  readonly placeholder?: string | undefined;
  readonly hasAutoFocus?: boolean | undefined;
  /** The native `name`, left out while disabled. */
  readonly htmlName?: string | undefined;
  /** The native `autocomplete`. */
  readonly autoComplete?: string | undefined;
  /** The native `spellcheck`; left out, the browser decides. */
  readonly hasSpellCheck?: boolean | undefined;
}

type InputOptions<M> = Parameters<typeof Input.Input<M>>[1];

/** The kit's `Input` and `Field` options, and the text of `Field`'s error. */
export interface TextInputBehaviorProps<M> {
  /** The kit `Field`'s `key`, for a view that draws several fields. */
  readonly key?: string | undefined;
  /** `Input`'s `value` and `disabled`, and `Field`'s `invalid`. */
  readonly props: Input.InputProps & Pick<Field.FieldProps, "invalid">;
  readonly onUpdate?: InputOptions<M>["onUpdate"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The caller's `h.input`, to set a ref or stack a kit part on it, such as
   * `Dialog`'s `initialFocus`. `h.input` when left out.
   */
  readonly element?: Input.InputElement<M> | undefined;
  /**
   * The `InputGroup` the input sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * input draws only its bordered box, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export type TextInputProps<M> = TextInputLookProps & TextInputBehaviorProps<M>;

export const TextInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "`Input`'s `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "`Input`'s `onUpdate`." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`Input`'s and `Field`'s `props.disabled`.",
  },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `onUpdate` sends a message.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "The spinner that shows `changeAction` pending.",
  },
  onEnter: {
    rule: "kit-owns-it",
    reason: "A form's submit handles Enter.",
  },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "A key handler goes on the caller's `element`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  startIcon: {
    rule: "out-of-scope",
    reason: "The icon inside the field, before the text.",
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
    reason: "A class goes on the caller's `element`.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "An inline style goes on the caller's `element`.",
  },
} satisfies OmittedProps;

const flag = (on: boolean) => (on ? "" : undefined);

/**
 * A labelled one-line text field with Astryx's look. Draws the label, the
 * description when there is one, and the bordered input; the field keeps
 * whether its input has focus, so a view that draws several gives each its
 * own place in the tree.
 */
export const TextInput = <M>(h: Html.H<M>, props: TextInputProps<M>) => {
  const group = props.inputGroup;
  const inputSize = props.size ?? group?.size ?? "md";
  const isReadOnly = props.isReadOnly === true;
  const box = ({
    control,
    status,
    isAttached,
    isDisabled,
    isRequired,
    describedBy,
  }: Omit<FieldControl, "member" | "group">) => {
    const input = Input.Input(h, {
      element: control(
        withTextEntry(
          withStyleX(props.element ?? h.input, [
            textInputStyles.input,
            isDisabled && textInputStyles.inputDisabled,
          ]),
          props,
        )
          .attr("type", props.type ?? "text")
          .attr("name", isDisabled ? undefined : props.htmlName)
          .attr("placeholder", props.placeholder)
          .attr("autocomplete", props.autoComplete)
          .attr(
            "spellcheck",
            props.hasSpellCheck === undefined
              ? undefined
              : String(props.hasSpellCheck),
          )
          .attr("readonly", flag(isReadOnly))
          .attr("autofocus", flag(props.hasAutoFocus === true))
          .attr("data-autofocus", flag(props.hasAutoFocus === true))
          .attr("aria-required", isRequired ? "true" : undefined)
          // Astryx names a member by the group's label, then its own.
          .attr(
            "aria-label",
            group === undefined ? undefined : `${group.label} ${props.label}`,
          )
          .attr("aria-describedby", describedBy),
      ),
      props: { value: props.props.value, disabled: isDisabled },
      onUpdate: props.onUpdate,
    });
    return withStyleX(
      withThemeProps(elementOf(h, "div"), "text-input", {
        size: inputSize,
        status,
        disabled: isDisabled ? "disabled" : undefined,
        readonly: isReadOnly ? "readonly" : undefined,
      }),
      [
        wrapperStyles.base,
        wrapperStyles.textField,
        inputRowSizeStyles[inputSize],
        isDisabled && wrapperStyles.disabled,
        status !== undefined && statusBorderStyles[status],
        status !== undefined && !isDisabled && statusHoverShadowStyles[status],
        group !== undefined && inputGroupMemberStyles.inGroup,
        props.controlXstyle,
      ],
    )
      .attr(INPUT_GROUP_ITEM, group === undefined ? undefined : "")
      .children(
        input,
        status !== undefined &&
          isAttached &&
          withThemeProps(
            Icon(h, { icon: status, size: "md", color: status }),
            "input-status-icon",
            { size: "md", status },
          ),
      );
  };
  // In a group, the group's field draws the label, description and message,
  // and its status icon is left out, as Astryx's is.
  if (group !== undefined)
    return box({
      control: group.member,
      status: props.props.invalid === true ? "error" : props.status?.type,
      isAttached: false,
      isDisabled: props.props.disabled === true || group.isDisabled,
      isRequired: resolveOptionality(props).isRequired,
      describedBy: group.describedBy,
    });
  return TextField(h, {
    id: "text-input",
    key: props.key,
    look: props,
    props: props.props,
    error: props.error,
    control: box,
  });
};
