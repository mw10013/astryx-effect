// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavItem`, ported from Astryx 0.7.19
 * `SideNav/SideNavItem.tsx` to an Effect UI view function: a row in a
 * `SideNav`, a link with an optional icon, the label and passive end
 * content. The look is Astryx's exported `NavItem/navItemStyles.stylex.ts`,
 * with its focus ring and overlay; the row and label styles are copied, since
 * Astryx keeps them private.
 *
 * With `href`, the row is a link, and the selected one carries
 * `aria-current="page"`, as Astryx's does. Without `href`, or disabled, it is
 * a button; a disabled one keeps its tab stop with `aria-disabled`, and its
 * clicks stop at the button, as Astryx's disabled handlers stop them. A click
 * handler goes on the returned row, which a click on the link bubbles to.
 *
 * Plain links, not the kit's `NavigationLinks`: its parts are a `ul` of `li`s
 * the consumer draws inside one `view` closure, where Astryx's rows are `div`s
 * that sit anywhere among a `SideNav`'s sections and headings, and Astryx's
 * nav moves focus with Tab alone, not the arrow keys `NavigationLinks` adds.
 *
 * Left out: nested items with their expand toggle and motion; the row's
 * `actions`; the icon-only rail of a collapsed `SideNav`, with its tooltip
 * and its submenu popover; closing the phone drawer on a click; the touch
 * press.
 */

import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";
import type { IconNode } from "lucide";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type SideNavItemSize = "sm" | "md" | "lg";

// Copied from Astryx 0.7.19 `SideNav/SideNavItem.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  label: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  endContent: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
  },
});

/** Stops a disabled row's clicks, Enter's and Space's included, at the button. */
const StopDisabledClicks = Mount.makeStream(
  "SideNavItem.StopDisabledClicks",
  {},
  (button: HTMLButtonElement) =>
    Stream.fromEventListener<MouseEvent>(button, "click").pipe(
      Stream.tap((event) =>
        Effect.sync(() => {
          event.preventDefault();
          event.stopPropagation();
        }),
      ),
      Stream.drain,
    ),
);

export interface SideNavItemProps<M> {
  readonly label: string;
  readonly href?: string | undefined;
  /** The current page, filled in neutral and marked `aria-current="page"`. */
  readonly isSelected?: boolean | undefined;
  /** A button with `aria-disabled` that keeps its tab stop. */
  readonly isDisabled?: boolean | undefined;
  /** A Lucide glyph before the label. */
  readonly icon?: IconNode | undefined;
  /** The glyph in place of `icon` while the item is selected. */
  readonly selectedIcon?: IconNode | undefined;
  /** Passive content after the label, such as a count. */
  readonly endContent?: View.Input<M>;
  /** `md` by default. */
  readonly size?: SideNavItemSize | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SideNavItemOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the item is an `<a>`.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "A click handler goes on the returned row.",
  },
  actions: {
    rule: "out-of-scope",
    reason: "Secondary controls at the row's end, with their own focus ring.",
  },
  children: {
    rule: "out-of-scope",
    reason: "Nested items, indented under the row.",
  },
  collapsible: {
    rule: "out-of-scope",
    reason: "The expand toggle and motion of nested items.",
  },
} satisfies OmittedProps;

/**
 * A side nav row with Astryx's look. Returns the row's `div` builder with
 * the link or button drawn inside; chain attributes and handlers on it, not
 * children.
 */
export const SideNavItem = <M>(
  h: Html.H<M>,
  props: SideNavItemProps<M>,
): ElementOf<M, "div"> => {
  const size = props.size ?? "md";
  const isSelected = props.isSelected === true;
  const isDisabled = props.isDisabled === true;
  const icon =
    isSelected && props.selectedIcon !== undefined
      ? props.selectedIcon
      : props.icon;
  const content = [
    icon === undefined
      ? null
      : Icon(h, {
          icon,
          size: "sm",
          color: isSelected ? "inherit" : isDisabled ? "disabled" : "secondary",
        }),
    withStyleX(elementOf(h, "span"), [styles.label]).children(props.label),
    props.endContent === undefined ||
    props.endContent === null ||
    props.endContent === false ||
    props.endContent === ""
      ? null
      : withStyleX(elementOf(h, "span"), [styles.endContent]).children(
          props.endContent,
        ),
  ];
  const look = [
    focusOutlineStyles.focusVisible,
    navItemStyles.item,
    interactionOverlayStyles.backgroundColor,
    navItemStyles[size],
    isSelected && navItemStyles.selected,
    isDisabled && navItemStyles.disabled,
  ];
  const themed = <T extends "a" | "button">(tag: T) =>
    withStyleX(
      withThemeProps(elementOf(h, tag), "side-nav-item", {
        size,
        selected: isSelected ? "selected" : undefined,
        disabled: isDisabled ? "disabled" : undefined,
      }),
      look,
    ).attr("aria-current", isSelected ? "page" : undefined);
  const control =
    props.href !== undefined && !isDisabled
      ? themed("a").attr("href", props.href)
      : isDisabled
        ? themed("button")
            .attr("type", "button")
            .attr("aria-disabled", "true")
            .onMount(StopDisabledClicks())
        : themed("button").attr("type", "button");
  return withStyleX(elementOf(h, "div"), [styles.root, props.xstyle]).children(
    control.children(...content),
  );
};
