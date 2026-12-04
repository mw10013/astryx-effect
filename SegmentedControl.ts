// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SegmentedControl` and `SegmentedControlItem`, ported from Astryx
 * 0.7.17 `SegmentedControl/SegmentedControl.tsx` and
 * `SegmentedControl/SegmentedControlItem.tsx` to an Effect UI view function
 * over the kit's `ToggleGroup`. The styles are copied from those files, which
 * keep them private; the focus ring and the hover overlay are Astryx's
 * exported ones.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as ToggleGroup from "effect/ui/kit/ToggleGroup";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type SegmentedControlSize = "sm" | "md" | "lg";
export type SegmentedControlLayout = "hug" | "fill";

export interface SegmentedControlProps<M, V extends string = string> {
  /** The selected segment's value. */
  readonly value: V;
  /** The message for a newly selected segment; `undefined` sends none. */
  readonly onChange: (value: V) => M | undefined;
  /** The group's `aria-label`, never drawn. */
  readonly label: string;
  /** `md` by default. */
  readonly size?: SegmentedControlSize | undefined;
  /** `hug` sizes to the segments; `fill` stretches them across the container. */
  readonly layout?: SegmentedControlLayout | undefined;
  /** Disables and dims every segment. */
  readonly isDisabled?: boolean | undefined;
  /** Why the control is disabled, shown as the native `title` while it is. */
  readonly disabledMessage?: string | undefined;
  /** StyleX styles merged after the control's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SegmentedControlOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "`SegmentedControlItem` elements; the items are the third argument.",
  },
} satisfies OmittedProps;

export interface SegmentedControlItemProps<M, V extends string = string> {
  readonly value: V;
  /** The segment's text, or its `aria-label` when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Content<M> | string | undefined;
  readonly isDisabled?: boolean | undefined;
}

export const SegmentedControlItemOmittedProps = {} satisfies OmittedProps;

// Copied from Astryx 0.7.17 `SegmentedControl/SegmentedControl.tsx`.
const controlStyles = stylex.create({
  container: {
    position: "relative",
    isolation: "isolate",
    display: "inline-flex",
    alignItems: "center",
    width: "fit-content",
    // Astryx's segments are `[role="radio"]`; the kit's are `[aria-pressed]`.
    maxWidth: {
      default: "none",
      ":has([aria-pressed]:not([aria-label]))": "100%",
    },
    minWidth: {
      default: "auto",
      ":has([aria-pressed]:not([aria-label]))": 0,
    },
    gap: spacingVars["--spacing-0-5"],
    "--_segmented-control-padding": spacingVars["--spacing-0-5"],
    padding: "var(--_segmented-control-padding)",
    backgroundColor: colorVars["--color-neutral"],
  },
  fill: {
    display: "flex",
    width: "100%",
  },
  disabled: {
    opacity: 0.5,
  },
});

// Copied from Astryx 0.7.17 `SegmentedControl/SegmentedControl.tsx`.
const controlSizeStyles = stylex.create({
  sm: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
  md: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
  lg: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
});

// Copied from Astryx 0.7.17 `SegmentedControl/SegmentedControlItem.tsx`.
const itemStyles = stylex.create({
  base: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    whiteSpace: "nowrap",
    minWidth: 0,
    transitionProperty: "color, background-color, box-shadow",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  selected: {
    forcedColorAdjust: "none",
    color: {
      default: colorVars["--color-text-primary"],
      "@media (forced-colors: active)": "HighlightText",
    },
    fontWeight: fontWeightVars["--font-weight-semibold"],
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      "@media (forced-colors: active)": "Highlight",
    },
    boxShadow: shadowVars["--shadow-low"],
  },
  disabled: {
    cursor: "default",
    color: colorVars["--color-text-disabled"],
  },
  fill: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  iconOnly: {
    flexShrink: 0,
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
  },
});

const CONCENTRIC_RADIUS =
  "max(0px, calc(var(--_segmented-control-radius) - var(--_segmented-control-padding)))";

// Copied from Astryx 0.7.17 `SegmentedControl/SegmentedControlItem.tsx`.
const itemSizeStyles = stylex.create({
  sm: {
    height: `calc(${sizeVars["--size-element-sm"]} - 4px)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  md: {
    height: `calc(${sizeVars["--size-element-md"]} - 4px)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-3"],
  },
  lg: {
    height: `calc(${sizeVars["--size-element-lg"]} - 4px)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-3"],
  },
});

// Copied from Astryx 0.7.17 `SegmentedControl/SegmentedControlItem.tsx`.
const iconSizeStyles = stylex.create({
  sm: { width: "14px", height: "14px" },
  md: { width: "16px", height: "16px" },
  lg: { width: "18px", height: "18px" },
});

/**
 * One choice among a few segments. Draws a `ToggleGroup` of one pressed item
 * at a time: Tab reaches the group once, the arrow keys move between the
 * segments, and a click on another segment sends `onChange` with its value.
 * The items are the third argument, where Astryx takes
 * `SegmentedControlItem` children.
 *
 * Unlike Astryx's, the group is a `role="group"` of pressed buttons, the
 * kit's markup, not a radio group. Focus moves without selecting, and Tab
 * returns to the segment focused last, or the first, not the selected one.
 * It has no sliding selection, touch press feedback, wider touch target or
 * arrow-key hint, and `disabledMessage` is a `title`, not a tooltip.
 */
export const SegmentedControl = <M, V extends string = string>(
  h: Html.H<M>,
  props: SegmentedControlProps<M, V>,
  items: readonly SegmentedControlItemProps<M, V>[],
) => {
  const size = props.size ?? "md";
  const isFill = props.layout === "fill";
  const isDisabled = props.isDisabled === true;
  return ToggleGroup.ToggleGroup(h, {
    props: {
      value: [props.value],
      items: items.map((item) => ({
        value: item.value,
        disabled: item.isDisabled,
      })),
      disabled: isDisabled,
    },
    // The kit sends `[]` for a press on the pressed segment, which changes
    // nothing. Its values are the items', so each is a `V`.
    onEmit: ({ value: [value] }) =>
      value === undefined ? undefined : props.onChange(value as V),
    view: (group) =>
      group
        .root(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "segmented-control", { size }),
            [
              controlStyles.container,
              controlSizeStyles[size],
              isFill && controlStyles.fill,
              isDisabled && controlStyles.disabled,
              props.xstyle,
            ],
          )
            .attr("aria-label", props.label)
            .attr("title", isDisabled ? props.disabledMessage : undefined),
        )
        .children(
          items.map((item) => {
            const isSelected = item.value === props.value;
            const isItemDisabled = isDisabled || item.isDisabled === true;
            const isLabelHidden = item.isLabelHidden === true;
            const button = withStyleX(elementOf(h, "button"), [
              focusOutlineStyles.focusVisible,
              itemStyles.base,
              itemSizeStyles[size],
              isFill && itemStyles.fill,
              isLabelHidden && itemStyles.iconOnly,
              isSelected && itemStyles.selected,
              !isSelected &&
                !isItemDisabled &&
                interactionOverlayStyles.backgroundColor,
              isItemDisabled && itemStyles.disabled,
            ]).attr("aria-label", isLabelHidden ? item.label : undefined);
            // After the part, so Astryx's `data-disabled="disabled"` replaces
            // the kit's empty flag.
            return withThemeProps(
              group.item({ element: button, value: item.value }),
              "segmented-control-item",
              {
                size,
                selected: isSelected ? "selected" : undefined,
                disabled: isItemDisabled ? "disabled" : undefined,
              },
            ).children(
              item.icon !== undefined &&
                withStyleX(elementOf(h, "span"), [
                  itemStyles.icon,
                  iconSizeStyles[size],
                ]).children(item.icon),
              !isLabelHidden &&
                withStyleX(elementOf(h, "span"), itemStyles.labelText).children(
                  item.label,
                ),
            );
          }),
        ),
  });
};
