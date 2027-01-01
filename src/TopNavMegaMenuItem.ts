// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavMegaMenuItem`, ported from Astryx 0.7.35
 * `TopNav/TopNavMegaMenuItem.tsx` to an Effect UI view function: a link in a
 * `TopNavMegaMenu`'s panel, with a title, a description and an icon in a tile.
 * With the mega menu's `panel` it closes the panel on a pick, and draws as a
 * drawer row in `AppShell`'s phone drawer.
 *
 * Actions use a native button. Left out: an inert tile.
 */

import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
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
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { PressFeedback } from "./pressFeedback.ts";
import type { TopNavMegaMenuPanel } from "./TopNavMegaMenu.ts";

// Copied from Astryx 0.7.35 `TopNav/TopNavMegaMenuItem.tsx`.
const styles = stylex.create({
  button: {
    appearance: "none",
    borderWidth: 0,
    textAlign: "start",
    backgroundColor: "transparent",
  },
  desktop: {
    display: "flex",
    alignItems: "flex-start",
    gap: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    textDecoration: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    borderWidth: 0,
    borderStyle: "none",
    color: "inherit",
    fontFamily: "inherit",
    textAlign: "start",
    boxSizing: "border-box",
    width: "100%",
  },
  desktopIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-neutral"],
    flexShrink: 0,
    color: colorVars["--color-icon-secondary"],
  },
  desktopContent: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  desktopTitle: {
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-primary"],
  },
  desktopDescription: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
  drawerItem: {
    paddingInlineStart: spacingVars["--spacing-6"],
    alignItems: "flex-start",
    textDecoration: "none",
  },
  drawerItemIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 32,
    height: 32,
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-neutral"],
    flexShrink: 0,
    color: colorVars["--color-icon-secondary"],
    marginBlockStart: spacingVars["--spacing-0-5"],
  },
  drawerItemContent: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    minWidth: 0,
  },
  drawerItemDescription: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    fontWeight: fontWeightVars["--font-weight-normal"],
  },
});

export interface TopNavMegaMenuItemProps<M, R = never> {
  readonly title: string;
  readonly href?: string | undefined;
  readonly onPress?: M | undefined;
  /** A line below the title. */
  readonly description?: string | undefined;
  /** Drawn in the tile before the title, typically an `Icon`. */
  readonly icon?: View.Input<M, R>;
  /** `false` keeps the panel open after the item is picked. */
  readonly hasCloseOnSelect?: boolean | undefined;
  /** The mega menu's panel, which its `items` function is given. */
  readonly panel?: TopNavMegaMenuPanel | undefined;
  /** StyleX styles merged after the item's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TopNavMegaMenuItemOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the item is an `<a>`.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "Actions take onPress. Link handlers can use the returned builder.",
  },
} satisfies OmittedProps;

export function TopNavMegaMenuItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuItemProps<M, R> & {
    readonly onPress: M;
    readonly href?: undefined;
  },
): ElementOf<M, "button", R>;
export function TopNavMegaMenuItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuItemProps<M, R> & { readonly href: string },
): ElementOf<M, "a", R>;
export function TopNavMegaMenuItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuItemProps<M, R>,
): ElementOf<M, "a", R> | ElementOf<M, "button", R>;
export function TopNavMegaMenuItem<M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuItemProps<M, R>,
): ElementOf<M, "a", R> | ElementOf<M, "button", R> {
  const { panel } = props;
  const isDrawerRow = panel?.renderMode === "drawer-content";
  const hasDescription =
    props.description !== undefined && props.description !== "";
  const look = <T extends "a" | "button">(element: ElementOf<M, T>) =>
    withStyleX(
      withThemeProps(element, "top-nav-mega-menu-item", {
        mode: isDrawerRow ? "drawer" : undefined,
      }),
      [
        element.tag === "button" && styles.button,
        focusOutlineStyles.focusVisible,
        isDrawerRow ? navItemStyles.item : styles.desktop,
        interactionOverlayStyles.backgroundColor,
        isDrawerRow && styles.drawerItem,
        props.xstyle,
      ],
    )
      .onMount(PressFeedback())
      .children(
        isRenderable(props.icon)
          ? withStyleX(
              elementOf(h, "div"),
              isDrawerRow ? styles.drawerItemIcon : styles.desktopIcon,
            ).children(props.icon)
          : null,
        withStyleX(
          elementOf(h, "div"),
          isDrawerRow ? styles.drawerItemContent : styles.desktopContent,
        ).children(
          isDrawerRow
            ? props.title
            : withStyleX(elementOf(h, "span"), styles.desktopTitle).children(
                props.title,
              ),
          hasDescription
            ? withStyleX(
                elementOf(h, "span"),
                isDrawerRow
                  ? styles.drawerItemDescription
                  : styles.desktopDescription,
              ).children(props.description)
            : null,
        ),
      );
  if (props.href !== undefined || props.onPress === undefined) {
    const link = elementOf(h, "a").attr("href", props.href);
    return look(
      panel?.link?.({
        element: link,
        closeOnClick: props.hasCloseOnSelect !== false,
      }) ?? link,
    );
  }
  const button = h.button.attr("type", "button").on("click", props.onPress);
  return look(
    props.hasCloseOnSelect === false
      ? button
      : (panel?.action?.(button) ?? button),
  );
}
