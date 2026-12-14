// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CheckboxInput`, ported from Astryx 0.7.23
 * `CheckboxInput/CheckboxInput.tsx` and `Indicator/CheckboxIndicator.tsx` to
 * an Effect UI view function over the kit's `Checkbox`. The label, the
 * description and the status box take `field.ts`'s copies of Astryx's
 * `FieldLabel` and `FieldStatus` looks.
 *
 * The behavior props, `key`, `props`, `onEmit` and `element`, are the kit's,
 * as `effect/ui/kit/Checkbox` documents them. The look props keep Astryx's
 * names.
 *
 * The kit's checkbox is a `<button role="checkbox">`, so the button is the
 * box Astryx draws as its indicator, where Astryx draws the box beside a
 * hidden native `<input>`; the focus ring is the button's own, on the same
 * box. Unlike Astryx's, a disabled checkbox is natively `disabled`, as the
 * kit makes it, so it leaves the tab order.
 *
 * Left out: the loading spinner and `aria-busy`; the touch hit band, the
 * press controller's paint and the long-press hold (the `:active` fill
 * stays); a click on the description toggling the box; the disabled
 * message's tooltip, which is a `title` on the row instead.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import type * as View from "effect/ui/View";

import {
  type FieldStatusType,
  type FormLayoutDefaults,
  labelStyles,
  resolveOptionality,
  statusColorStyles,
  statusStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import { indicatorScope } from "./indicatorMarkers.stylex";
import {
  classOf,
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type CheckboxInputSize = "sm" | "md";

const HOVER = "@media (hover: hover)";
const COARSE = "@media (pointer: coarse)";

// Copied from Astryx 0.7.23 `CheckboxInput/CheckboxInput.tsx`.
const styles = stylex.create({
  container: {
    display: "flex",
    alignItems: "center",
    gap: `var(--_checkbox-input-gap, ${spacingVars["--spacing-2"]})`,
  },
  containerLabelHidden: {
    gap: 0,
  },
  checkboxWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    isolation: "isolate",
  },
  // Astryx's press layer over the box, with only its `:active` fill: the
  // press controller that paints a touch press is not ported.
  indicatorPressOverlay: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: radiusVars["--radius-inner"],
      pointerEvents: "none",
      backgroundColor: {
        default: "transparent",
        [stylex.when.ancestor(":active", indicatorScope)]: {
          default: colorVars["--color-overlay-pressed"],
          [COARSE]: "transparent",
        },
      },
    },
  },
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
  },
  // Astryx's `labelIcon` slot, `renderIconSlot`'s inline box.
  labelIcon: {
    display: "inline-flex",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.23 `Indicator/CheckboxIndicator.tsx`, with the
// button's own resets and cursor, which Astryx's hidden input carries.
const boxStyles = stylex.create({
  box: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    padding: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderRadius: radiusVars["--radius-inner"],
    cursor: { default: "pointer", ":disabled": "default" },
    transitionProperty: "background-color, border-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  unchecked: {
    color: colorVars["--color-accent"],
    borderColor: {
      default: colorVars["--color-border-control"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-border-control"]}, ${colorVars["--color-tint-hover"]} 20%)`,
      },
    },
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-background-surface"]}, ${colorVars["--color-tint-hover"]} 5%)`,
      },
    },
  },
  checked: {
    color: colorVars["--color-on-accent"],
    borderColor: {
      default: colorVars["--color-accent"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
    backgroundColor: {
      default: colorVars["--color-accent"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  disabled: {
    opacity: 0.5,
    borderColor: {
      default: colorVars["--color-border"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: colorVars["--color-border"],
      },
    },
  },
  disabledUnchecked: {
    backgroundColor: {
      default: colorVars["--color-background-muted"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: colorVars["--color-background-muted"],
      },
    },
  },
  checkmark: {
    display: "none",
    color: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "CanvasText",
    },
  },
  checkmarkVisible: {
    display: "block",
  },
  indeterminateMark: {
    display: "none",
    backgroundColor: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "CanvasText",
    },
    borderRadius: radiusVars["--radius-full"],
  },
  indeterminateMarkVisible: {
    display: "block",
  },
});

// Copied from Astryx 0.7.23 `Indicator/CheckboxIndicator.tsx`.
const boxSizeStyles = stylex.create({
  sm: { width: 20, height: 20 },
  md: { width: 24, height: 24 },
});

// Copied from Astryx 0.7.23 `Indicator/CheckboxIndicator.tsx`.
const checkmarkSizeStyles = stylex.create({
  sm: {
    width: `calc((100% + 2 * ${borderVars["--border-width"]}) * 12 / 20)`,
    height: `calc((100% + 2 * ${borderVars["--border-width"]}) * 12 / 20)`,
  },
  md: {
    width: `calc((100% + 2 * ${borderVars["--border-width"]}) * 14 / 24)`,
    height: `calc((100% + 2 * ${borderVars["--border-width"]}) * 14 / 24)`,
  },
});

// Copied from Astryx 0.7.23 `Indicator/CheckboxIndicator.tsx`.
const indeterminateSizeStyles = stylex.create({
  sm: {
    width: `calc((100% + 2 * ${borderVars["--border-width"]}) / 2)`,
    height: 2,
  },
  md: {
    width: `calc((100% + 2 * ${borderVars["--border-width"]}) / 2)`,
    height: 2,
  },
});

/** The props that draw the checkbox, with Astryx's names and values. */
export interface CheckboxInputLookProps<M> {
  /** Names the checkbox; always drawn, visually hidden when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn below the label, and describes the checkbox. */
  readonly description?: string | undefined;
  /** Shows "Optional" after the label; wins over `isRequired`. */
  readonly isOptional?: boolean | undefined;
  /** Shows "Required" after the label, and is the kit's `required`. */
  readonly isRequired?: boolean | undefined;
  /**
   * The `FormLayout` the checkbox sits in, which its fields callback hands
   * over. Its `defaultOptionality` decides which marker the label shows, but
   * never makes the checkbox required: unchecked is an answer.
   */
  readonly formLayout?: FormLayoutDefaults | undefined;
  /** `md` by default. */
  readonly size?: CheckboxInputSize | undefined;
  /** Drawn before the label text, such as an `Icon` of size `sm`. */
  readonly labelIcon?: View.Input<M> | undefined;
  /**
   * Draws a message box below the checkbox, which describes it; an `error`
   * marks it invalid.
   */
  readonly status?:
    | { readonly type: FieldStatusType; readonly message?: string | undefined }
    | undefined;
  /** Why the checkbox is disabled, shown as the row's `title` while it is. */
  readonly disabledMessage?: string | undefined;
  /** The whole field's width. Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** StyleX styles merged after the field's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Checkbox` options, and the caller's button. */
export interface CheckboxInputBehaviorProps<M> extends Pick<
  View.Child.Options<never, Checkbox.CheckboxEvents, M>,
  "key" | "onEmit"
> {
  /** The kit's props; `required` is `isRequired`. */
  readonly props: Omit<Checkbox.CheckboxProps, "required">;
  /**
   * The caller's `h.button`, to set a ref, a handler or stack a kit part on
   * it. `h.button` when left out.
   */
  readonly element?: ElementOf<M, "button"> | undefined;
}

export type CheckboxInputProps<M> = CheckboxInputLookProps<M> &
  CheckboxInputBehaviorProps<M>;

export const CheckboxInputOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The kit's `props.checked` and `props.indeterminate`.",
  },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  isReadOnly: { rule: "kit-owns-it", reason: "The kit's `props.readOnly`." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `onEmit` sends a message.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "The spinner in the box that shows `changeAction` pending.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "A focus handler goes on the caller's `element`.",
  },
  onBlur: {
    rule: "kit-owns-it",
    reason: "A blur handler goes on the caller's `element`.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * A labelled checkbox with Astryx's look. A click on the box or the label,
 * or Space on the focused box, emits the kit's `Toggled` with the value to
 * store; Enter does nothing.
 */
export const CheckboxInput = <M>(
  h: Html.H<M>,
  props: CheckboxInputProps<M>,
) => {
  const boxSize = props.size ?? "md";
  const isLabelHidden = props.isLabelHidden === true;
  const isRequired = props.isRequired === true;
  const { description, status } = props;
  const message = status?.message ?? "";
  const idKey = props.key ?? props.label;
  const id = props.props.id ?? h.id("checkbox-input", idKey);
  const descriptionId = h.id("checkbox-input-description", idKey);
  const statusId = h.id("checkbox-input-status", idKey);
  const describedBy = [
    description === undefined ? undefined : descriptionId,
    message === "" ? undefined : statusId,
  ].filter((part) => part !== undefined);
  return Checkbox.Checkbox(h, {
    key: props.key,
    props: { ...props.props, id, required: isRequired },
    onEmit: props.onEmit,
    view: (checkbox) => {
      // The kit's, so a disabled `CheckboxGroup` around it disables it too.
      const isDisabled = checkbox.disabled;
      const isChecked = checkbox.checked && !checkbox.indeterminate;
      const isMarked = checkbox.checked || checkbox.indeterminate;
      // After the part, so Astryx's `data-checked="checked"` replaces the
      // kit's empty flag.
      const box = withThemeProps(
        checkbox.root(
          withStyleX(props.element ?? h.button, [
            focusOutlineStyles.focusVisible,
            boxStyles.box,
            boxSizeStyles[boxSize],
            isMarked ? boxStyles.checked : boxStyles.unchecked,
            isDisabled && boxStyles.disabled,
            isDisabled && !isMarked && boxStyles.disabledUnchecked,
          ])
            // Only what is set: an unset one would clear a kit part's on
            // the caller's `element`, such as a field `member`'s.
            .attrs(
              Object.fromEntries(
                Object.entries({
                  "aria-describedby":
                    describedBy.length === 0
                      ? undefined
                      : describedBy.join(" "),
                  "aria-invalid":
                    status?.type === "error"
                      ? "true"
                      : isRequired
                        ? "false"
                        : undefined,
                }).filter(([, value]) => value !== undefined),
              ),
            ),
        ),
        "checkbox-indicator",
        {
          size: boxSize,
          checked: checkbox.indeterminate
            ? "indeterminate"
            : checkbox.checked
              ? "checked"
              : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ).children(
        withThemeProps(
          h.svg.class(
            classOf([
              boxStyles.checkmark,
              checkmarkSizeStyles[boxSize],
              isChecked && boxStyles.checkmarkVisible,
            ]),
          ),
          "checkbox-indicator-check",
          { size: boxSize },
        )
          .attrs({ viewBox: "0 0 10 10", "aria-hidden": "true" })
          .children(
            h.path.attrs({
              d: "M8.5 2.5L4 7.5L1.5 5",
              stroke: "currentColor",
              "stroke-width": "1.5",
              fill: "none",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            }),
          ),
        withStyleX(
          withThemeProps(elementOf(h, "span"), "checkbox-indicator-dash", {
            size: boxSize,
          }),
          [
            boxStyles.indeterminateMark,
            indeterminateSizeStyles[boxSize],
            checkbox.indeterminate && boxStyles.indeterminateMarkVisible,
          ],
        ),
      );
      const { marker } = resolveOptionality(props);
      const label = withStyleX(
        withThemeProps(
          withThemeProps(elementOf(h, "label"), "checkbox-label", {}),
          "field-label",
          {},
        ),
        [
          labelStyles.label,
          isDisabled && labelStyles.labelDisabled,
          isLabelHidden && labelStyles.srOnly,
        ],
      )
        .attr("for", id)
        .children(
          props.labelIcon !== undefined &&
            withStyleX(elementOf(h, "span"), styles.labelIcon).children(
              props.labelIcon,
            ),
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
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "checkbox-input", {
          size: boxSize,
        }),
        [props.xstyle],
        { width: size(props.width) },
      ).children(
        withStyleX(elementOf(h, "div"), [
          styles.container,
          isLabelHidden && styles.containerLabelHidden,
          !isDisabled && indicatorScope,
        ])
          .attr("title", isDisabled ? props.disabledMessage : undefined)
          .children(
            withStyleX(elementOf(h, "div"), [
              styles.checkboxWrapper,
              !isDisabled && styles.indicatorPressOverlay,
            ]).children(box),
            withStyleX(elementOf(h, "div"), styles.labelWrapper).children(
              description === undefined
                ? label
                : withStyleX(elementOf(h, "div"), [
                    labelStyles.labelGroup,
                    isLabelHidden && labelStyles.labelGroupHidden,
                  ]).children(
                    label,
                    withStyleX(elementOf(h, "span"), [
                      labelStyles.description,
                      isLabelHidden && labelStyles.srOnly,
                    ])
                      .attr("id", descriptionId)
                      .children(description),
                  ),
            ),
          ),
        status !== undefined &&
          message !== "" &&
          withStyleX(
            withThemeProps(elementOf(h, "div"), "field-status", {
              type: status.type,
              variant: "detached",
            }),
            [
              statusStyles.base,
              statusStyles.detached,
              statusColorStyles[status.type],
            ],
          )
            .attr("id", statusId)
            .attr("role", status.type === "error" ? "alert" : "status")
            .children(
              withStyleX(
                elementOf(h, "span"),
                statusStyles.detachedContent,
              ).children(
                withStyleX(
                  elementOf(h, "span"),
                  statusStyles.detachedIcon,
                ).children(
                  withThemeProps(
                    Icon(h, { icon: status.type, size: "sm" }),
                    "field-status-icon",
                    { type: status.type },
                  ),
                ),
                h.span.children(message),
              ),
            ),
      );
    },
  });
};
