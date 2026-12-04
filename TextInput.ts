// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TextInput`, ported from Astryx 0.7.17 `TextInput/TextInput.tsx`
 * to an Effect UI view function over the kit's `Field` and `Input`. The
 * styles are copied from that file and from the ones it draws with, which
 * Astryx keeps private: `Field/Field.tsx`, `Field/FieldLabel.tsx`,
 * `Field/inputStyles.stylex.ts`, `FieldStatus/FieldStatus.tsx` and
 * `VisuallyHidden/VisuallyHidden.tsx`.
 *
 * The behavior props, `props`, `onUpdate`, `error` and `element`, are the
 * kit's, as `effect/ui/kit/Field` and `effect/ui/kit/Input` document them.
 * The look props keep Astryx's names. `Field` points the label at the input,
 * the input at its description and error, and marks an invalid field.
 * `Input` shows `props.value` and sends `onUpdate` on every edit.
 *
 * Unlike Astryx's, a disabled input is natively `disabled`, as the kit's
 * `Input` makes it, so it leaves the tab order; Astryx keeps it focusable
 * with `aria-disabled`, and its focus ring for that case is left out.
 *
 * An invalid field draws Astryx's error look, and `error` in Astryx's
 * message box: the kit's error, a live `role="alert"`. A `status` message, a
 * warning's or a success's, draws in the same box with `role="status"`,
 * where Astryx speaks each through its own live regions. A disabled field
 * keeps its message, but the kit marks no disabled field invalid.
 *
 * Left out: the message box's entry animation; a click on the wrapper or the
 * description focusing the input; `InputGroup` and `FormLayout` placement.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Field from "effect/ui/kit/Field";
import * as Input from "effect/ui/kit/Input";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { StatusIcon } from "./statusIcon.ts";
import { visuallyHiddenStyles } from "./visuallyHidden.ts";

export type TextInputType =
  | "text"
  | "password"
  | "email"
  | "search"
  | "tel"
  | "url";
export type TextInputSize = "sm" | "md" | "lg";
export type TextInputStatusType = "error" | "warning" | "success";
/** The status an invalid field leaves to `status`; `props.invalid` is the error. */
export type TextInputLookStatusType = Exclude<TextInputStatusType, "error">;
export type TextInputStatusVariant = "attached" | "detached";
export type EnterKeyHint =
  | "enter"
  | "done"
  | "go"
  | "next"
  | "previous"
  | "search"
  | "send";
export type InputMode =
  | "none"
  | "text"
  | "tel"
  | "url"
  | "email"
  | "numeric"
  | "decimal"
  | "search";
export type AutoCapitalize =
  | "off"
  | "none"
  | "on"
  | "sentences"
  | "words"
  | "characters";

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`, so the 16px floor
// that stops iOS Safari zooming into a focused field skips other touch
// browsers.
const IOS = "@supports (-webkit-touch-callout: none)";
const NOT_DISABLED_HOVER =
  ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))';
const FOCUS_RING = `inset 0px 0px 0px 2px ${colorVars["--color-accent-muted"]}`;

// Copied from Astryx 0.7.17 `TextInput/TextInput.tsx`.
const styles = stylex.create({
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

// Copied from Astryx 0.7.17 `Field/inputStyles.stylex.ts`.
const wrapperStyles = stylex.create({
  base: {
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: {
      default: colorVars["--color-border-emphasized"],
      ":focus-within": {
        default: colorVars["--color-accent"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
    "--_field-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_field-radius)",
    backgroundColor: colorVars["--color-background-surface"],
    transitionProperty: "border-color, box-shadow",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": `inset 0px 0px 0px 2px color-mix(in srgb, ${colorVars["--color-border-emphasized"]} 30%, transparent)`,
      },
      ":focus-within": FOCUS_RING,
    },
    outline: "none",
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
    borderColor: colorVars["--color-border-emphasized"],
    boxShadow: "none",
  },
  textField: {
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
      [COARSE]: "0s",
    },
  },
});

const rowHeight = (size: string, fontSize: string) =>
  `max(${size}, calc(${fontSize} * ${typeScaleVars["--text-body-leading"]} + 2 * ${borderVars["--border-width"]}))`;
const IOS_FONT = `max(1rem, ${typeScaleVars["--text-body-size"]})`;

// Copied from Astryx 0.7.17 `Field/inputStyles.stylex.ts`.
const sizeStyles = stylex.create({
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

// Copied from Astryx 0.7.17 `Field/inputStyles.stylex.ts`: its status border
// and focus-within border, which set the same colors.
const statusBorderStyles = stylex.create({
  warning: {
    borderColor: {
      default: colorVars["--color-border-warning"],
      ":focus-within": {
        default: colorVars["--color-border-warning"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
  error: {
    borderColor: {
      default: colorVars["--color-border-error"],
      ":focus-within": {
        default: colorVars["--color-border-error"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
  success: {
    borderColor: {
      default: colorVars["--color-border-success"],
      ":focus-within": {
        default: colorVars["--color-border-success"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
});

// Copied from Astryx 0.7.17 `Field/inputStyles.stylex.ts`.
const statusHoverShadowStyles = stylex.create({
  warning: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-warning"],
      },
      ":focus-within": FOCUS_RING,
    },
  },
  error: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-error"],
      },
      ":focus-within": FOCUS_RING,
    },
  },
  success: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-success"],
      },
      ":focus-within": FOCUS_RING,
    },
  },
});

// Copied from Astryx 0.7.17 `Field/Field.tsx`.
const fieldStyles = stylex.create({
  container: {
    display: "flex",
    flexDirection: "column",
    isolation: "isolate",
    minWidth: 0,
  },
  containerGap: {
    gap: spacingVars["--spacing-1"],
  },
  inputStatusWrapper: {
    display: "flex",
    flexDirection: "column",
    isolation: "isolate",
    "--_field-status-overlap": {
      default: `calc(${sizeVars["--size-element-md"]} / 2)`,
      ':has(> [data-size="sm"])': `calc(${sizeVars["--size-element-sm"]} / 2)`,
      ':has(> [data-size="lg"])': `calc(${sizeVars["--size-element-lg"]} / 2)`,
    },
  },
  attachedStatusLayer: {
    position: "relative",
    zIndex: -1,
  },
});

const ATTACHED_OVERLAP = `var(--_field-status-overlap, ${spacingVars["--spacing-1-5"]})`;

// Copied from Astryx 0.7.17 `FieldStatus/FieldStatus.tsx`.
const statusStyles = stylex.create({
  base: {
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  attached: {
    marginTop: `calc(-1 * ${ATTACHED_OVERLAP})`,
    paddingBlockStart: `calc(${ATTACHED_OVERLAP} + ${spacingVars["--spacing-2"]})`,
    paddingBlockEnd: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    borderEndStartRadius: radiusVars["--radius-element"],
    borderEndEndRadius: radiusVars["--radius-element"],
    pointerEvents: "none",
  },
  detached: {
    marginTop: spacingVars["--spacing-1"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
  },
  detachedContent: {
    display: "flex",
    alignItems: "flex-start",
    gap: spacingVars["--spacing-1"],
  },
  detachedIcon: {
    display: "inline-flex",
    alignItems: "center",
    height: `calc(${typeScaleVars["--text-supporting-size"]} * ${typeScaleVars["--text-supporting-leading"]})`,
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.17 `FieldStatus/FieldStatus.tsx`.
const statusColorStyles = stylex.create({
  warning: {
    backgroundColor: colorVars["--color-warning-muted"],
    color: colorVars["--color-on-warning-muted"],
  },
  error: {
    backgroundColor: colorVars["--color-error-muted"],
    color: colorVars["--color-on-error-muted"],
  },
  success: {
    backgroundColor: colorVars["--color-success-muted"],
    color: colorVars["--color-on-success-muted"],
  },
});

// Copied from Astryx 0.7.17 `Field/FieldLabel.tsx`.
const labelStyles = stylex.create({
  labelGroup: {
    display: "flex",
    flexDirection: "column",
  },
  labelGroupHidden: {
    display: "contents",
  },
  label: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-primary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  labelDisabled: {
    color: colorVars["--color-text-disabled"],
    cursor: "default",
  },
  srOnly: {
    borderStyle: "none",
    clip: "rect(0, 0, 0, 0)",
    height: 1,
    insetInlineStart: 0,
    margin: -1,
    overflow: "hidden",
    padding: 0,
    pointerEvents: "none",
    position: "absolute",
    top: 0,
    userSelect: "none",
    whiteSpace: "nowrap",
    width: 1,
  },
  optionalRequired: {
    fontWeight: fontWeightVars["--font-weight-normal"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  description: {
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface TextInputLookProps {
  /** Names the input; always drawn, visually hidden when `isLabelHidden`. */
  readonly label: string;
  /** The native `type`, `text` by default. */
  readonly type?: TextInputType | undefined;
  /** `md` by default. */
  readonly size?: TextInputSize | undefined;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn between the label and the input, which it describes. */
  readonly description?: string | undefined;
  /** Shows "Optional" after the label; wins over `isRequired`. */
  readonly isOptional?: boolean | undefined;
  /** Shows "Required" after the label and sets `aria-required`. */
  readonly isRequired?: boolean | undefined;
  /** Sets the native `readonly`: shown at full opacity, not editable. */
  readonly isReadOnly?: boolean | undefined;
  readonly placeholder?: string | undefined;
  /**
   * Colors the border of a valid field. A `message` draws below the input,
   * which it describes.
   */
  readonly status?:
    | {
        readonly type: TextInputLookStatusType;
        readonly message?: string | undefined;
      }
    | undefined;
  /**
   * `attached`, the default, draws the message box under the input and the
   * status icon in it; `detached` draws the box apart, with its own icon.
   */
  readonly statusVariant?: TextInputStatusVariant | undefined;
  readonly hasAutoFocus?: boolean | undefined;
  /** The native `name`, left out while disabled. */
  readonly htmlName?: string | undefined;
  /** The whole field's width. Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** The native `autocomplete`. */
  readonly autoComplete?: string | undefined;
  /** The native `enterkeyhint`. */
  readonly enterKeyHint?: EnterKeyHint | undefined;
  /** The native `inputmode`. */
  readonly inputMode?: InputMode | undefined;
  /** The native `autocapitalize`. */
  readonly autoCapitalize?: AutoCapitalize | undefined;
  /** The native `autocorrect`, `on` or `off`. */
  readonly hasAutoCorrect?: boolean | undefined;
  /** The native `spellcheck`; left out, the browser decides. */
  readonly hasSpellCheck?: boolean | undefined;
  /** StyleX styles for the field: the label, the input and the status. */
  readonly containerXstyle?: stylex.StyleXStyles | undefined;
  /** StyleX styles for the bordered box around the input. */
  readonly controlXstyle?: stylex.StyleXStyles | undefined;
}

type InputOptions<M> = Parameters<typeof Input.Input<M>>[1];

/** The kit's `Input` and `Field` options, and the text of `Field`'s error. */
export interface TextInputBehaviorProps<M> {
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
    reason: "A tooltip; no tooltip is ported.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip; no tooltip is ported.",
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

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * A labelled one-line text field with Astryx's look. Draws the label, the
 * description when there is one, and the bordered input; the field keeps
 * whether its input has focus, so a view that draws several gives each its
 * own place in the tree.
 */
export const TextInput = <M>(h: Html.H<M>, props: TextInputProps<M>) => {
  const inputSize = props.size ?? "md";
  const isLabelHidden = props.isLabelHidden === true;
  const isDisabled = props.props.disabled === true;
  const isReadOnly = props.isReadOnly === true;
  const isOptional = props.isOptional === true;
  const isRequired = props.isRequired === true && !isOptional;
  const isError = props.props.invalid === true;
  const status: TextInputStatusType | undefined = isError
    ? "error"
    : props.status?.type;
  const message = (isError ? props.error : props.status?.message) ?? "";
  const isAttached = props.statusVariant !== "detached";
  const { description } = props;
  // A warning's or a success's message box, or a disabled error's, which the
  // kit draws no error for.
  const statusId = h.id("text-input-status", props.label);
  return Field.Field(h, {
    props: {
      disabled: isDisabled,
      invalid: props.props.invalid,
      described: description !== undefined,
    },
    view: (field) => {
      const marker = isOptional ? "Optional" : isRequired ? "Required" : null;
      const label = withStyleX(
        withThemeProps(field.label(h.label), "field-label", {}),
        [
          labelStyles.label,
          isDisabled && labelStyles.labelDisabled,
          isLabelHidden && labelStyles.srOnly,
        ],
      ).children(
        props.label,
        marker !== null &&
          withStyleX(
            elementOf(h, "span"),
            labelStyles.optionalRequired,
          ).children(
            h.span.attr("aria-hidden", "true").children(" ∙ "),
            marker,
          ),
      );
      const input = Input.Input(h, {
        element: field.control(
          withStyleX(props.element ?? h.input, [
            styles.input,
            isDisabled && styles.inputDisabled,
          ])
            .attr("type", props.type ?? "text")
            .attr("name", isDisabled ? undefined : props.htmlName)
            .attr("placeholder", props.placeholder)
            .attr("autocomplete", props.autoComplete)
            .attr("enterkeyhint", props.enterKeyHint)
            .attr("inputmode", props.inputMode)
            .attr("autocapitalize", props.autoCapitalize)
            .attr(
              "autocorrect",
              props.hasAutoCorrect === undefined
                ? undefined
                : props.hasAutoCorrect
                  ? "on"
                  : "off",
            )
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
            .attr(
              "aria-describedby",
              message !== "" && !(isError && !isDisabled)
                ? statusId
                : undefined,
            ),
        ),
        props: { value: props.props.value, disabled: isDisabled },
        onUpdate: props.onUpdate,
      });
      const control = withStyleX(
        withThemeProps(elementOf(h, "div"), "text-input", {
          size: inputSize,
          status,
          disabled: isDisabled ? "disabled" : undefined,
          readonly: isReadOnly ? "readonly" : undefined,
        }),
        [
          wrapperStyles.base,
          wrapperStyles.textField,
          sizeStyles[inputSize],
          isDisabled && wrapperStyles.disabled,
          status !== undefined && statusBorderStyles[status],
          status !== undefined &&
            !isDisabled &&
            statusHoverShadowStyles[status],
          props.controlXstyle,
        ],
      ).children(
        input,
        status !== undefined &&
          isAttached &&
          withThemeProps(
            StatusIcon(h, status, "md", status),
            "input-status-icon",
            { size: "md", status },
          ),
      );
      const statusBox =
        status === undefined || message === ""
          ? null
          : withStyleX(
              withThemeProps(
                (isError ? field.error(h.div) : undefined) ??
                  h.div.attr("id", statusId).attr("role", "status"),
                "field-status",
                { type: status, variant: isAttached ? "attached" : "detached" },
              ),
              [
                statusStyles.base,
                isAttached ? statusStyles.attached : statusStyles.detached,
                statusColorStyles[status],
                isAttached && fieldStyles.attachedStatusLayer,
              ],
            ).children(
              isAttached
                ? message
                : withStyleX(
                    elementOf(h, "span"),
                    statusStyles.detachedContent,
                  ).children(
                    withStyleX(
                      elementOf(h, "span"),
                      statusStyles.detachedIcon,
                    ).children(
                      withThemeProps(
                        StatusIcon(h, status, "sm", "inherit"),
                        "field-status-icon",
                        { type: status },
                      ),
                    ),
                    h.span.children(message),
                  ),
            );
      // Astryx's fallback for an error without a message, so assistive
      // technology hears the error. Not an alert, as Astryx's isn't.
      const fallback =
        isError &&
        message === "" &&
        field
          .error(
            withStyleX(
              elementOf(h, "span"),
              visuallyHiddenStyles.visuallyHidden,
            ),
          )
          ?.attr("role", undefined)
          .children("Invalid value");
      return withStyleX(
        withThemeProps(field.root(h.div), "field", {}),
        [
          fieldStyles.container,
          !isLabelHidden && fieldStyles.containerGap,
          props.containerXstyle,
        ],
        { width: size(props.width) },
      ).children(
        description === undefined
          ? label
          : withStyleX(elementOf(h, "div"), [
              labelStyles.labelGroup,
              isLabelHidden && labelStyles.labelGroupHidden,
            ]).children(
              label,
              withStyleX(field.description(h.span), [
                labelStyles.description,
                isLabelHidden && labelStyles.srOnly,
              ]).children(description),
            ),
        isAttached
          ? withStyleX(
              elementOf(h, "div"),
              fieldStyles.inputStatusWrapper,
            ).children(control, fallback, statusBox)
          : [control, fallback, statusBox],
      );
    },
  });
};
