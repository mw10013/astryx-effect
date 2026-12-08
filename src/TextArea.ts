// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TextArea`, ported from Astryx 0.7.19 `TextArea/TextArea.tsx` to
 * an Effect UI view function over the kit's `Field`, whose `control` takes a
 * `<textarea>`. The field around it is `field.ts`'s, shared with
 * `TextInput`.
 *
 * The behavior props, `key`, `props`, `onUpdate`, `error` and `element`,
 * follow the kit's `Field` and `Input`. The kit has no text-area view
 * function, so this one writes the value, `disabled` and the `input`
 * handler as `Input` does.
 * `props.value` is what the text area shows, and `onUpdate` is what every
 * edit sends. Without `onUpdate`, an `input` handler on the caller's
 * `element` stays, for a caller that needs the selection with the value.
 *
 * A field stretched by `containerXstyle`, with a box stretched by
 * `controlXstyle`, stretches its text area, so a text area can fill a
 * dialog; Astryx's keeps the height `rows` gives it.
 *
 * Unlike Astryx's, a disabled text area is natively `disabled`, as the kit's
 * controls are, so it leaves the tab order.
 *
 * Left out: `statusVariant: 'tooltip'`, which hides the status message behind
 * hover and focus; use `attached` or `detached` (#146).
 */

import {
  colorVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";

import {
  type FieldLookProps,
  statusBorderStyles,
  statusHoverShadowStyles,
  type TextEntryLookProps,
  TextField,
  withTextEntry,
  wrapperStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type TextAreaSize = "sm" | "md" | "lg";

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.19 `TextArea/TextArea.tsx`.
const styles = stylex.create({
  wrapper: {
    zIndex: 1,
    display: "block",
    paddingBlock: 0,
    paddingInline: 0,
    "--_textarea-inline-padding": spacingVars["--spacing-2"],
  },
  // Not Astryx's: a box the caller stretches with `controlXstyle` stretches
  // the text area; inert in a box of its own height.
  stretch: {
    display: "flex",
    flexDirection: "column",
  },
  textarea: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    minWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: "var(--_textarea-inline-padding)",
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
    resize: "vertical",
  },
  textareaStretch: {
    flexGrow: 1,
  },
  textareaDisabled: {
    cursor: "default",
  },
  textareaWithStatus: {
    paddingInlineEnd: `calc(var(--_textarea-inline-padding) + ${spacingVars["--spacing-6"]})`,
  },
  endSlot: {
    position: "absolute",
    top: spacingVars["--spacing-2"],
    insetInlineEnd: "var(--_textarea-inline-padding)",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.19 `TextArea/TextArea.tsx`.
const sizeStyles = stylex.create({
  sm: {},
  md: {},
  lg: {
    paddingBlock: spacingVars["--spacing-2"],
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface TextAreaLookProps extends FieldLookProps, TextEntryLookProps {
  /** `md` by default; sets the inner padding, as `rows` sets the height. */
  readonly size?: TextAreaSize | undefined;
  /** Sets the native `readonly`: shown at full opacity, not editable. */
  readonly isReadOnly?: boolean | undefined;
  readonly placeholder?: string | undefined;
  /** The native `rows`, 3 by default. */
  readonly rows?: number | undefined;
  /** The native `maxlength`, in UTF-16 code units. */
  readonly htmlMaxLength?: number | undefined;
  /** The native `spellcheck`, on by default. */
  readonly hasSpellCheck?: boolean | undefined;
  readonly hasAutoFocus?: boolean | undefined;
  /** The native `name`, left out while disabled. */
  readonly htmlName?: string | undefined;
  /** The native `autocomplete`. */
  readonly autoComplete?: string | undefined;
}

/** A `<textarea>` builder, from the caller's `h.textarea`. */
export type TextAreaElement<M> = Html.VoidElement<
  M,
  never,
  Html.EventsOf<"textarea">,
  HTMLTextAreaElement,
  "textarea"
>;

/** The kit's `Field` options, the text area's value, and `Field`'s error. */
export interface TextAreaBehaviorProps<M> {
  /** The kit `Field`'s `key`, for a view that draws several fields. */
  readonly key?: string | undefined;
  /** The text area's `value` and `disabled`, as `Input`'s, and `Field`'s `invalid`. */
  readonly props: {
    readonly value: string;
    readonly disabled?: boolean | undefined;
  } & Pick<Field.FieldProps, "invalid">;
  /** The message an edit sends, from the value the user left in the field. */
  readonly onUpdate?:
    | ((event: { readonly value: string }) => NoInfer<M> | undefined)
    | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The caller's `h.textarea`, to set a ref, a key handler, or, without
   * `onUpdate`, its own `input` handler. `h.textarea` when left out.
   */
  readonly element?: TextAreaElement<M> | undefined;
}

export type TextAreaProps<M> = TextAreaLookProps & TextAreaBehaviorProps<M>;

export const TextAreaOmittedProps = {
  value: { rule: "kit-owns-it", reason: "`props.value`, as `Input`'s." },
  onChange: { rule: "kit-owns-it", reason: "`onUpdate`, as `Input`'s." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`props.disabled`, as `Input`'s and `Field`'s.",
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
  maxLength: {
    rule: "out-of-scope",
    reason:
      "The character counter and its live announcements; `htmlMaxLength` caps the text.",
  },
  onPaste: {
    rule: "kit-owns-it",
    reason: "A paste handler goes on the caller's `element`.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "A focus handler goes on the caller's `element`.",
  },
  onBlur: {
    rule: "kit-owns-it",
    reason: "A blur handler goes on the caller's `element`.",
  },
  ref: {
    rule: "react-runtime",
    reason: "A React ref; `Html.ref` goes on the caller's `element`.",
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

const withValue = <M>(
  element: TextAreaElement<M>,
  props: TextAreaBehaviorProps<M>["props"],
  onUpdate: TextAreaBehaviorProps<M>["onUpdate"],
): TextAreaElement<M> => {
  const disabled = props.disabled === true;
  return element.forward((node) => {
    if (onUpdate !== undefined && node.handlers.input !== undefined) {
      throw new Error(
        "TextArea: the element already handles input, which onUpdate would replace. Send the message from onUpdate",
      );
    }
    const textarea = node
      .value(props.value)
      .attrs({ "aria-disabled": undefined, "data-disabled": flag(disabled) })
      .disabled(disabled);
    return !disabled && onUpdate !== undefined
      ? textarea.on("input", ({ value }) => onUpdate({ value }))
      : textarea;
  });
};

/**
 * A labelled multi-line text field with Astryx's look. Draws the label, the
 * description when there is one, and the bordered text area; the field keeps
 * whether its text area has focus, so a view that draws several gives each
 * its own place in the tree.
 */
export const TextArea = <M>(h: Html.H<M>, props: TextAreaProps<M>) => {
  const areaSize = props.size ?? "md";
  const isReadOnly = props.isReadOnly === true;
  return TextField(h, {
    id: "text-area",
    key: props.key,
    look: props,
    props: props.props,
    error: props.error,
    control: ({
      control,
      status,
      isAttached,
      isDisabled,
      isRequired,
      describedBy,
    }) => {
      const hasIcon = status !== undefined && isAttached;
      const textarea = withValue(
        control(
          withTextEntry(
            withStyleX(
              withThemeProps(
                props.element ?? h.textarea,
                "text-area-control",
                {},
              ),
              [
                styles.textarea,
                styles.textareaStretch,
                sizeStyles[areaSize],
                isDisabled && styles.textareaDisabled,
                hasIcon && styles.textareaWithStatus,
              ],
            ),
            props,
          )
            .attr("name", isDisabled ? undefined : props.htmlName)
            .attr("placeholder", props.placeholder)
            .attr("rows", String(props.rows ?? 3))
            .attr(
              "maxlength",
              props.htmlMaxLength === undefined
                ? undefined
                : String(props.htmlMaxLength),
            )
            .attr("autocomplete", props.autoComplete)
            .attr("spellcheck", String(props.hasSpellCheck ?? true))
            .attr("readonly", flag(isReadOnly))
            .attr("autofocus", flag(props.hasAutoFocus === true))
            .attr("data-autofocus", flag(props.hasAutoFocus === true))
            .attr("aria-required", isRequired ? "true" : undefined)
            .attr("aria-describedby", describedBy),
        ),
        { value: props.props.value, disabled: isDisabled },
        props.onUpdate,
      );
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "text-area", {
          size: areaSize,
          status,
          disabled: isDisabled ? "disabled" : undefined,
          readonly: isReadOnly ? "readonly" : undefined,
        }),
        [
          wrapperStyles.base,
          wrapperStyles.textField,
          styles.wrapper,
          styles.stretch,
          isDisabled && wrapperStyles.disabled,
          status !== undefined && statusBorderStyles[status],
          status !== undefined &&
            !isDisabled &&
            statusHoverShadowStyles[status],
          props.controlXstyle,
        ],
      ).children(
        textarea,
        hasIcon &&
          withStyleX(elementOf(h, "span"), styles.endSlot).children(
            withThemeProps(
              Icon(h, { icon: status, size: "md", color: status }),
              "input-status-icon",
              { size: "md", status },
            ),
          ),
      );
    },
  });
};
