// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TextArea`: a `<textarea>` as the control of the kit's `Field`,
 * with the look of Astryx 0.7.35 `TextArea/TextArea.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Field` documents it. The kit's
 * `Input` takes only an `<input>`, so the value and `onUpdate` go on the
 * `<textarea>` here.
 *
 * A field stretched by `containerXstyle`, with a box stretched by
 * `controlXstyle`, stretches its text area, so a text area can fill a
 * dialog; Astryx's keeps the height `rows` gives it.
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
import * as Iterable from "effect/Iterable";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";

import {
  attachedStatusIcon,
  type FieldLookProps,
  statusBoxStyles,
  type TextEntryLookProps,
  TextField,
  withTextEntry,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Spinner } from "./Spinner.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type TextAreaSize = "sm" | "md" | "lg";

const GRAPHEMES = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });
const NUMBER = new Intl.NumberFormat(LOCALE);
const COUNTER_SPACE = spacingVars["--spacing-7"];
const COUNTER_TEXT_END = `calc(var(--_textarea-inline-padding) + ${spacingVars["--spacing-2"]})`;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `TextArea/TextArea.tsx`.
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
  textareaWithBusyStatus: {
    paddingInlineEnd: `calc(var(--_textarea-inline-padding) + ${spacingVars["--spacing-12"]})`,
  },
  textareaWithStatus: {
    paddingInlineEnd: `calc(var(--_textarea-inline-padding) + ${spacingVars["--spacing-6"]})`,
  },
  textareaWithStartIcon: {
    paddingInlineStart: `calc(var(--_textarea-inline-padding) + ${spacingVars["--spacing-6"]})`,
  },
  textareaWithCounter: {
    paddingBottom: COUNTER_SPACE,
    scrollPaddingBlockEnd: COUNTER_SPACE,
    paddingInlineEnd: COUNTER_TEXT_END,
  },
  wrapperWithCounter: {
    "::before": {
      content: '""',
      position: "absolute",
      insetInlineStart: 0,
      insetInlineEnd: COUNTER_TEXT_END,
      bottom: 0,
      boxSizing: "content-box",
      height: COUNTER_SPACE,
      paddingBlockEnd: "inherit",
      backgroundColor: "inherit",
      borderEndStartRadius: "inherit",
    },
  },
  startIcon: {
    position: "absolute",
    top: spacingVars["--spacing-2"],
    insetInlineStart: "var(--_textarea-inline-padding)",
    pointerEvents: "none",
    display: "flex",
  },
  counter: {
    position: "absolute",
    bottom: spacingVars["--spacing-1"],
    insetInlineEnd: COUNTER_TEXT_END,
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  counterError: {
    color: colorVars["--color-text-error"],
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

// Copied from Astryx 0.7.35 `TextArea/TextArea.tsx`.
const sizeStyles = stylex.create({
  sm: {},
  md: {},
  lg: {
    paddingBlock: spacingVars["--spacing-2"],
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface TextAreaLookProps extends FieldLookProps, TextEntryLookProps {
  readonly isLoading?: boolean | undefined;

  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default; sets the inner padding, as `rows` sets the height. */
  readonly size?: TextAreaSize | undefined;
  /** Sets the native `readonly`: shown at full opacity, not editable. */
  readonly isReadOnly?: boolean | undefined;
  readonly placeholder?: string | undefined;
  /** The native `rows`, 3 by default. */
  readonly rows?: number | undefined;
  readonly startIcon?: Glyph | IconName | undefined;
  readonly maxLength?: number | undefined;
  /** The native `maxlength`, in UTF-16 code units. */
  readonly htmlMaxLength?: number | undefined;
  /** The native `spellcheck`; left out, the browser decides. */
  readonly hasSpellCheck?: boolean | undefined;
  /** The native `name`. */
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

/**
 * A labelled multi-line text field with Astryx's look. Draws the label, the
 * description when there is one, and the bordered text area; the field keeps
 * whether its text area has focus, so a view that draws several gives each
 * its own place in the tree.
 */
export const TextArea = <M>(h: Html.H<M>, props: TextAreaProps<M>) => {
  const areaSize = props.size ?? "md";
  const { maxLength } = props;
  const count =
    maxLength === undefined
      ? 0
      : Iterable.size(GRAPHEMES.segment(props.props.value));
  const counterId =
    maxLength === undefined
      ? undefined
      : h.id("text-area-counter", props.key ?? props.label);
  const over = maxLength !== undefined && count > maxLength;
  const isReadOnly = props.isReadOnly === true;
  return TextField(h, {
    id: "text-area",
    key: props.key,
    disabledMessage: props.disabledMessage,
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
      const field = control(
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
              props.startIcon !== undefined && styles.textareaWithStartIcon,
              maxLength !== undefined && styles.textareaWithCounter,
              (hasIcon || props.isLoading) && styles.textareaWithStatus,
              hasIcon && props.isLoading && styles.textareaWithBusyStatus,
            ],
          ),
          props,
        )
          .attr("name", props.htmlName)
          .attr("placeholder", props.placeholder)
          .attr("rows", String(props.rows ?? 3))
          .attr("maxlength", props.htmlMaxLength?.toString())
          .attr("autocomplete", props.autoComplete)
          .attr("spellcheck", props.hasSpellCheck?.toString())
          .attr("readonly", flag(isReadOnly))
          .attr("aria-busy", props.isLoading ? "true" : undefined)
          .attr("required", flag(isRequired))
          .attr(
            "aria-describedby",
            [describedBy, counterId].filter(Boolean).join(" ") || undefined,
          ),
      ).value(props.props.value);
      const textarea =
        over && !isDisabled ? field.attr("aria-invalid", "true") : field;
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
          maxLength !== undefined && styles.wrapperWithCounter,
          isDisabled && wrapperStyles.disabled,
          statusBoxStyles(status, isDisabled),
          props.controlXstyle,
        ],
      ).children(
        props.startIcon !== undefined &&
          withStyleX(elementOf(h, "span"), styles.startIcon).children(
            Icon(h, { icon: props.startIcon, size: "sm", color: "secondary" }),
          ),
        props.onUpdate === undefined
          ? textarea
          : textarea.on("input", props.onUpdate),
        (hasIcon || props.isLoading) &&
          withStyleX(elementOf(h, "span"), styles.endSlot).children(
            props.isLoading &&
              Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
            attachedStatusIcon(h, status, isAttached),
          ),
        maxLength !== undefined &&
          withStyleX(
            withThemeProps(elementOf(h, "div"), "text-area-counter", {}),
            [styles.counter, over && styles.counterError],
          )
            .attr("id", counterId)
            .children(
              over && Icon(h, { icon: "warning", size: "sm" }),
              `${NUMBER.format(count)}/${NUMBER.format(maxLength)}`,
            ),
        maxLength !== undefined &&
          VisuallyHidden(h)
            .attr("role", "status")
            .children(
              over
                ? "Character limit exceeded"
                : count >= maxLength * 0.8
                  ? "Near the character limit"
                  : "",
            ),
      );
    },
  });
};
