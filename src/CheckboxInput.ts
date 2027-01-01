// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CheckboxInput`: the kit's `Checkbox` inside its `Field`, with the
 * look of Astryx 0.7.35 `CheckboxInput/CheckboxInput.tsx` and
 * `Indicator/CheckboxIndicator.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Checkbox` and
 * `effect/ui/kit/Field` document it.
 *
 * Left out: the long-hold fallback click and the disabled message's tooltip, which is a `title` on the row
 * instead.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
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
import * as Field from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import { ChoicePress, choiceStyles, HoldChoice } from "./choiceTouch.ts";
import {
  fieldLabel,
  type FieldLookStatusType,
  fieldStatus,
  type FormLayoutDefaults,
} from "./fieldParts.ts";
import { indicatorScope } from "./indicatorMarkers.stylex";
import { indicatorControl, indicatorOf } from "./indicators.ts";
import {
  classOf,
  cssSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";

export type CheckboxInputSize = "sm" | "md";

const HOVER = "@media (hover: hover)";
const COARSE = "@media (pointer: coarse)";

// Copied from Astryx 0.7.35 `CheckboxInput/CheckboxInput.tsx`.
const styles = stylex.create({
  container: {
    position: { default: null, [COARSE]: "relative" },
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
  indicatorPressOverlay: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: radiusVars["--radius-inner"],
      pointerEvents: "none",
      backgroundColor: {
        default: "var(--choice-press, transparent)",
        [stylex.when.ancestor(":active", indicatorScope)]: {
          default: colorVars["--color-overlay-pressed"],
          [COARSE]: "var(--choice-press, transparent)",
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

// Copied from Astryx 0.7.35 `Indicator/CheckboxIndicator.tsx`, with the
// button's own resets and cursor, which Astryx's hidden input carries.
const boxStyles = stylex.create({
  shape: { borderRadius: radiusVars["--radius-inner"] },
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

// Copied from Astryx 0.7.35 `Indicator/CheckboxIndicator.tsx`.
const boxSizeStyles = stylex.create({
  sm: { width: 20, height: 20 },
  md: { width: 24, height: 24 },
});

// Copied from Astryx 0.7.35 `Indicator/CheckboxIndicator.tsx`.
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

// Copied from Astryx 0.7.35 `Indicator/CheckboxIndicator.tsx`.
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
  readonly isLoading?: boolean | undefined;

  /** Names the checkbox; always drawn, visually hidden when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn below the label, and describes the checkbox. */
  readonly description?: string | undefined;
  /** Shows "Optional" after the label; wins over `isRequired`. */
  readonly isOptional?: boolean | undefined;
  /** Shows "Required" after the label; the kit's `required`. */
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
  /** A warning's or a success's message, drawn below the checkbox. */
  readonly status?:
    | {
        readonly type: FieldLookStatusType;
        readonly message?: string | undefined;
      }
    | undefined;
  /** Why the checkbox is disabled, shown as the row's `title` while it is. */
  readonly disabledMessage?: string | undefined;
  /** The whole field's width. Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** StyleX styles merged after the field's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Checkbox` and `Field` options, and the text of `Field`'s error. */
export interface CheckboxInputBehaviorProps<M> extends Pick<
  View.Child.Options<never, Checkbox.CheckboxEvents, M>,
  "key" | "onEmit"
> {
  /**
   * `Checkbox`'s props and `Field`'s `invalid`. `isRequired` is the kit's
   * `required`. A `CheckboxGroup`'s `parent` names the `id`s that its members
   * set here.
   */
  readonly props: Omit<Checkbox.CheckboxProps, "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type CheckboxInputProps<M> = CheckboxInputLookProps<M> &
  CheckboxInputBehaviorProps<M>;

export const CheckboxInputOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The kit's `props.checked` and `props.indeterminate`.",
  },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`Checkbox`'s and `Field`'s `props.disabled`.",
  },
  isReadOnly: { rule: "kit-owns-it", reason: "The kit's `props.readOnly`." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `onEmit` sends a message.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` handles the checkbox's focus.",
  },
  onBlur: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` handles the checkbox's blur.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** What `CheckboxIndicator` draws, with Astryx's names and values. */
export interface CheckboxIndicatorProps {
  readonly state: "checked" | "unchecked" | "indeterminate";
  readonly isDisabled?: boolean | undefined;
  /** `md` by default. */
  readonly size?: CheckboxInputSize | undefined;
}

const drawBox = <M, T extends "button" | "span">(
  h: Html.H<M>,
  element: ElementOf<M, T>,
  { state, isDisabled = false, size = "md" }: CheckboxIndicatorProps,
  isLoading = false,
) => {
  const isMarked = state !== "unchecked";
  return withStyleX(
    withThemeProps(element, "checkbox-indicator", {
      size,
      checked: isMarked ? state : undefined,
      disabled: isDisabled ? "disabled" : undefined,
    }),
    [
      boxStyles.box,
      boxSizeStyles[size],
      isMarked ? boxStyles.checked : boxStyles.unchecked,
      isDisabled && boxStyles.disabled,
      isDisabled && !isMarked && boxStyles.disabledUnchecked,
    ],
  )
    .attr("aria-busy", isLoading ? "true" : undefined)
    .children(
      isLoading
        ? Spinner(h, { size: "sm", shade: "inherit" }).attr(
            "aria-hidden",
            "true",
          )
        : withThemeProps(
            h.svg.class(
              classOf([
                boxStyles.checkmark,
                checkmarkSizeStyles[size],
                state === "checked" && boxStyles.checkmarkVisible,
              ]),
            ),
            "checkbox-indicator-check",
            { size },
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
          size,
        }),
        [
          boxStyles.indeterminateMark,
          indeterminateSizeStyles[size],
          !isLoading &&
            state === "indeterminate" &&
            boxStyles.indeterminateMarkVisible,
        ],
      ),
    );
};

/**
 * Astryx's `CheckboxIndicator`: the box alone, for a control drawn elsewhere.
 * It is Astryx's own drawing under any theme.
 */
export const CheckboxIndicator = <M>(
  h: Html.H<M>,
  props: CheckboxIndicatorProps,
) => drawBox(h, elementOf(h, "span"), props).attr("aria-hidden", "true");

type CheckboxParts = Parameters<
  Parameters<typeof Checkbox.Checkbox>[1]["view"]
>[0];

/**
 * The kit checkbox's `root` as Astryx's box and marks, without a label, for a
 * port that draws its own. It is drawn on `button`, which carries the field's
 * part, and takes its hover and press from the `indicatorScope` around it.
 */
export const checkboxBox = <M>(
  h: Html.H<M>,
  checkbox: CheckboxParts,
  button: ElementOf<M, "button">,
  size: CheckboxInputSize,
  isLoading = false,
) => {
  const state = checkbox.indeterminate
    ? "indeterminate"
    : checkbox.checked
      ? "checked"
      : "unchecked";
  const look = { state, isDisabled: checkbox.disabled, size } as const;
  const control = checkbox.root(button);
  const themed = indicatorOf(h, "checkbox");
  return withStyleX(elementOf(h, "div"), [
    styles.checkboxWrapper,
    !checkbox.disabled && styles.indicatorPressOverlay,
  ]).children(
    themed === undefined || isLoading
      ? drawBox(
          h,
          withStyleX(control, focusOutlineStyles.focusVisible),
          look,
          isLoading,
        )
      : indicatorControl(
          h,
          control,
          [boxStyles.shape, focusOutlineStyles.focusVisible],
          themed(h, look),
        ),
  );
};

/**
 * A labelled checkbox with Astryx's look. Draws the box, the label beside it
 * with the description below it, and the message box below the row; the kit's
 * `Field` keeps whether the checkbox has focus, so a view that draws several
 * gives each its own `key`.
 */
export const CheckboxInput = <M>(
  h: Html.H<M>,
  props: CheckboxInputProps<M>,
) => {
  const size = props.size ?? "md";
  const statusId = h.id("checkbox-input-status", props.key ?? props.label);
  return Field.Field(h, {
    key: props.key,
    props: {
      id: props.props.id,
      disabled: props.props.disabled,
      invalid: props.props.invalid,
      described: props.description !== undefined,
    },
    view: (field) =>
      Checkbox.Checkbox(h, {
        props: {
          ...props.props,
          readOnly: props.isLoading === true || props.props.readOnly,
          disabled: field.disabled,
          required: props.isRequired === true && props.isOptional !== true,
        },
        onEmit: props.onEmit,
        view: (checkbox) => {
          // The checkbox's, so a disabled `CheckboxGroup` around it counts too.
          const isDisabled = checkbox.disabled;
          const { describedBy, box } = fieldStatus(h, field, {
            id: statusId,
            error: props.error,
            status: props.status,
            variant: "detached",
          });
          return withStyleX(
            withThemeProps(field.root(h.div), "checkbox-input", { size }),
            [props.xstyle],
            {
              width: cssSize(props.width),
            },
          ).children(
            withStyleX(elementOf(h, "div"), [
              styles.container,
              !isDisabled && choiceStyles.row,
              props.isLabelHidden === true && styles.containerLabelHidden,
              !isDisabled && indicatorScope,
            ])
              .onMount(HoldChoice())
              .attr("title", isDisabled ? props.disabledMessage : undefined)
              .children(
                !isDisabled &&
                  !checkbox.readOnly &&
                  !props.isLabelHidden &&
                  withStyleX(field.label(h.label), [
                    choiceStyles.band,
                    touchHitAreaStyles.layer,
                  ])
                    .attr("aria-hidden", "true")
                    .attr("data-choice-band", "")
                    .onMount(ChoicePress()),
                checkboxBox(
                  h,
                  checkbox,
                  field.control(h.button).attr("aria-describedby", describedBy),
                  size,
                  props.isLoading,
                ),
                withStyleX(elementOf(h, "div"), styles.labelWrapper).children(
                  fieldLabel(h, field, {
                    element: withThemeProps(
                      field.label(h.label),
                      "checkbox-label",
                      {},
                    ),
                    look: props,
                    isDisabled,
                    icon:
                      props.labelIcon === undefined
                        ? undefined
                        : withStyleX(
                            elementOf(h, "span"),
                            styles.labelIcon,
                          ).children(props.labelIcon),
                  }),
                ),
              ),
            box,
          );
        },
      }),
  });
};
