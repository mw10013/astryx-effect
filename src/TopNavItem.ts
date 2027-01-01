// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavItem` as it draws in a top bar, ported from Astryx 0.7.35
 * `TopNav/TopNavItem.tsx` to an Effect UI view function with the
 * secondary text color, the overlay on hover, and the selected page filled in
 * neutral. Its styles are copied, since Astryx keeps them private; the focus
 * ring and the overlay are Astryx's exported ones. The disabled look is
 * copied from the exported `NavItem/navItemStyles.stylex.ts`, so it sits in
 * the same layer as the color it replaces.
 *
 * A disabled link keeps its tab stop without `href`, as Astryx's
 * does. A click handler goes on the returned builder. `children` draws in the
 * label's place, as Astryx's does, such as a `Text` that clamps a long email
 * to one line; `label` still names an icon-only item.
 *
 * With `renderMode: "drawer-content"`, the mode its `TopNav` draws in an
 * `AppShell`'s phone drawer, it is a full-width drawer row in Astryx's
 * exported `NavItem/navItemStyles.stylex.ts` look, as Astryx's item reads
 * its `TopNav`'s drawer mode from context.
 *
 * With `onPress` and no `href`, the item is a native action button.
 */

import {
  type NavItemSize,
  navItemStyles,
} from "@astryxdesign/core/NavItem/navItemStyles.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { PressFeedback } from "./pressFeedback.ts";
import type { TopNavRenderMode } from "./TopNav.ts";

// Copied from Astryx 0.7.35 `TopNav/TopNavItem.tsx`.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1-5"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    textDecoration: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color, color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  action: {
    appearance: "none",
    borderWidth: 0,
    textAlign: "start",
    backgroundColor: "transparent",
  },
  selected: {
    color: colorVars["--color-text-primary"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    backgroundColor: {
      default: colorVars["--color-neutral"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-neutral"],
      },
      ":active": colorVars["--color-neutral"],
      '[data-astryx-press="on"]': colorVars["--color-neutral"],
      '[data-astryx-press="fading"]': colorVars["--color-neutral"],
    },
    backgroundImage: {
      default: null,
      '[data-astryx-press="on"]': "none",
      '[data-astryx-press="fading"]': "none",
    },
  },
  iconOnly: {
    paddingInline: spacingVars["--spacing-2"],
  },
  // Copied from Astryx 0.7.35 `NavItem/navItemStyles.stylex.ts`.
  disabled: {
    color: colorVars["--color-text-disabled"],
    cursor: "default",
    pointerEvents: "none",
  },
});

export interface TopNavItemProps<M, R = never> {
  /** The visible text, or the `aria-label` when `isIconOnly`. */
  readonly label: string;
  readonly href?: string | undefined;
  readonly onPress?: M | undefined;
  /** The current page: filled in neutral, with `aria-current="page"`. */
  readonly isSelected?: boolean | undefined;
  /** A link without `href` that keeps its tab stop. */
  readonly isDisabled?: boolean | undefined;
  /** Draws only `icon`, named by `label`. */
  readonly isIconOnly?: boolean | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Content<M, R> | undefined;
  /** Drawn in the label's place; `label` still names an icon-only item. */
  readonly children?: View.Input<M, R> | undefined;
  /** The drawer row's height and padding, `md` by default; a top bar ignores it. */
  readonly size?: NavItemSize | undefined;
  /** Its `TopNav`'s render mode; a drawer row in `drawer-content`. */
  readonly renderMode?: TopNavRenderMode | undefined;
  /** StyleX styles merged after the item's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TopNavItemOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the item is an `<a>`.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason:
      "The action message is onPress. Link handlers can use the returned builder.",
  },
  target: {
    rule: "kit-owns-it",
    reason: "An attribute on the returned `<a>`.",
  },
  rel: { rule: "kit-owns-it", reason: "An attribute on the returned `<a>`." },
  download: {
    rule: "kit-owns-it",
    reason: "An attribute on the returned `<a>`.",
  },
  referrerPolicy: {
    rule: "kit-owns-it",
    reason: "The `referrerpolicy` attribute on the returned `<a>`.",
  },
} satisfies OmittedProps;

export function TopNavItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavItemProps<M, R> &
    ({ readonly href: string } | { readonly onPress?: undefined }),
): ElementOf<M, "a", R>;
export function TopNavItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavItemProps<M, R>,
): ElementOf<M, "a", R> | ElementOf<M, "button", R>;
export function TopNavItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavItemProps<M, R>,
): ElementOf<M, "a", R> | ElementOf<M, "button", R> {
  const isSelected = props.isSelected === true;
  const isDisabled = props.isDisabled === true;
  const isIconOnly = props.isIconOnly === true;
  const isDrawerRow = props.renderMode === "drawer-content";
  const dress = <T extends "a" | "button">(element: ElementOf<M, T>) =>
    withStyleX(
      withThemeProps(element, "top-nav-item", {
        mode: isDrawerRow ? "drawer" : undefined,
        selected: isSelected ? "selected" : undefined,
      }),
      isDrawerRow
        ? [
            element.tag === "button" && styles.action,
            focusOutlineStyles.focusVisible,
            navItemStyles.item,
            interactionOverlayStyles.backgroundColor,
            navItemStyles[props.size ?? "md"],
            isSelected && navItemStyles.selected,
            isDisabled && navItemStyles.disabled,
            props.xstyle,
          ]
        : [
            element.tag === "button" && styles.action,
            focusOutlineStyles.focusVisible,
            styles.base,
            interactionOverlayStyles.backgroundColor,
            isSelected && styles.selected,
            isDisabled && styles.disabled,
            isIconOnly && styles.iconOnly,
            props.xstyle,
          ],
    )
      .attr("aria-label", isIconOnly ? props.label : undefined)
      .attr("aria-current", isSelected ? "page" : undefined)
      .onMount(PressFeedback())
      .children(
        props.icon,
        isIconOnly ? null : (props.children ?? props.label),
      );
  return props.href === undefined && props.onPress !== undefined
    ? dress(
        h.button
          .attr("type", "button")
          .disabled(isDisabled)
          .on("click", props.onPress),
      )
    : dress(
        elementOf(h, "a")
          .attr("href", isDisabled ? undefined : props.href)
          .attr("role", isDisabled ? "link" : undefined)
          .attr("aria-disabled", isDisabled ? "true" : undefined)
          .attr("tabindex", isDisabled ? "0" : undefined),
      );
}
