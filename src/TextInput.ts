// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TextInput`: the kit's `Input` inside its `Field`, with the look of
 * Astryx 0.7.35 `TextInput/TextInput.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Input` and
 * `effect/ui/kit/Field` document it.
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

import { clearButton } from "./clearButton.ts";
import { makeClearFocus } from "./clearFocus.ts";
import {
  attachedStatusIcon,
  type FieldControl,
  type FieldLookProps,
  type FieldStatusType,
  type FieldStatusVariant,
  statusBoxStyles,
  type TextEntryLookProps,
  TextField,
  withTextEntry,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";

export type TextInputType =
  | "text"
  | "password"
  | "email"
  | "search"
  | "tel"
  | "url";
export type TextInputSize = "sm" | "md" | "lg";
export type TextInputStatusType = FieldStatusType;
export type TextInputStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `TextInput/TextInput.tsx`; `DateInput`'s input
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

// Copied from Astryx 0.7.35 `Field/inputStyles.stylex.ts`: its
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
  readonly isLoading?: boolean | undefined;

  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** The native `type`. */
  readonly type?: TextInputType | undefined;
  /** `md` by default. */
  readonly size?: TextInputSize | undefined;
  /** Sets the native `readonly`: shown at full opacity, not editable. */
  readonly isReadOnly?: boolean | undefined;
  readonly placeholder?: string | undefined;
  /** The glyph before the text, such as `svg(Search)`, or a registry name. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** A button that empties the field and focuses it, drawn while it has text. */
  readonly hasClear?: boolean | undefined;
  /** The native `name`. */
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
   * The clear button's own builder, such as the kit combobox's `clear` part,
   * which handles its press; `hasClear` draws it in place of the field's.
   */
  readonly clearElement?: ElementOf<M, "button"> | undefined;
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
  onEnter: {
    rule: "kit-owns-it",
    reason: "A form's submit handles Enter.",
  },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "A key handler goes on the caller's `element`.",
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

const TextInputFocus = makeClearFocus("AstryxTextInput");

const flag = (on: boolean) => (on ? "" : undefined);

/**
 * A labelled one-line text field with Astryx's look. Draws the label, the
 * description when there is one, and the bordered input; the field keeps
 * whether its input has focus, so a view that draws several gives each its
 * own place in the tree.
 */
export const TextInput = <M>(h: Html.H<M>, props: TextInputProps<M>) => {
  const inputSize = props.size ?? props.inputGroup?.size ?? "md";
  const isReadOnly = props.isReadOnly === true;
  const box = (
    {
      control,
      status,
      isAttached,
      isDisabled,
      isRequired,
      describedBy,
      name,
      boxXstyle,
    }: FieldControl,
    clear: ElementOf<M, "button"> | undefined,
  ) => {
    const input = Input.Input(h, {
      element: control(
        withTextEntry(
          withStyleX(props.element ?? h.input, [
            textInputStyles.input,
            isDisabled && textInputStyles.inputDisabled,
          ]),
          props,
        )
          .attr("type", props.type)
          .attr("name", props.htmlName)
          .attr("placeholder", props.placeholder)
          .attr("autocomplete", props.autoComplete)
          .attr("spellcheck", props.hasSpellCheck?.toString())
          .attr("readonly", flag(isReadOnly))
          .attr("aria-busy", props.isLoading ? "true" : undefined)
          .attr("required", flag(isRequired))
          .attr("aria-label", name)
          .attr("aria-describedby", describedBy),
      ),
      props: props.props,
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
        statusBoxStyles(status, isDisabled),
        boxXstyle,
        props.controlXstyle,
      ],
    ).children(
      props.startIcon !== undefined &&
        Icon(h, { icon: props.startIcon, size: "sm", color: "secondary" }),
      input,
      props.isLoading && Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
      clear !== undefined &&
        props.props.value !== "" &&
        !isDisabled &&
        !isReadOnly &&
        clearButton(h, `Clear ${props.label}`, clear),
      attachedStatusIcon(h, status, isAttached),
    );
  };
  return TextField(h, {
    id: "text-input",
    key: props.key,
    disabledMessage: props.disabledMessage,
    look: props,
    props: props.props,
    error: props.error,
    inputGroup: props.inputGroup,
    control: (field) =>
      props.hasClear !== true || props.clearElement !== undefined
        ? box(field, props.hasClear === true ? props.clearElement : undefined)
        : TextInputFocus(h, {
            key: props.key,
            view: (focus) =>
              box(
                { ...field, control: (b) => focus.target(field.control(b)) },
                focus
                  .clear(h.button)
                  .on("click", () => props.onUpdate?.({ value: "" })),
              ),
          }),
  });
};
