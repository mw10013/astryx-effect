// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavHeading`, ported from Astryx 0.7.35
 * `TopNav/TopNavHeading.tsx` to an Effect UI view function: the product's
 * name at the start of a `TopNav`, with an optional logo, a line above and a
 * line below it, and end content. The styles are copied, since Astryx keeps
 * them private.
 *
 * A heading with links and a menu uses a separate chevron trigger.
 * The panel anchors to that trigger. Without links the whole heading opens the menu.
 */

import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { navHeadingStyles, navHeadingText } from "./navHeading.ts";
import { headingMenu, type NavHeadingMenuProps } from "./NavHeadingMenu.ts";

// Copied from Astryx 0.7.35 `TopNav/TopNavHeading.tsx`.
const styles = stylex.create({
  root: {
    display: "grid",
    gridAutoFlow: "column",
    justifyContent: "start",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    minHeight: spacingVars["--spacing-8"],
    minWidth: 0,
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
    },
    paddingInlineEnd: spacingVars["--spacing-2"],
    paddingBlock: 0,
    boxSizing: "border-box",
    textDecoration: "none",
    color: colorVars["--color-text-primary"],
    cursor: "default",
  },
  columnsWithLogo: {
    gridTemplateColumns: "auto minmax(0, 1fr)",
  },
  columnsText: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
  columnsWithLogoAndLinks: {
    gridTemplateColumns: "auto minmax(min-content, 1fr)",
  },
  columnsWithLinks: {
    gridTemplateColumns: "minmax(min-content, 1fr)",
  },
  columnsWithLogoAndMenu: {
    gridTemplateColumns: `auto minmax(calc(${spacingVars["--spacing-7"]} + ${spacingVars["--spacing-1"]}), 1fr)`,
  },
  columnsWithMenu: {
    gridTemplateColumns: `minmax(calc(${spacingVars["--spacing-7"]} + ${spacingVars["--spacing-1"]}), 1fr)`,
  },
  logo: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  chevron: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: spacingVars["--spacing-7"],
    minHeight: spacingVars["--spacing-7"],
    color: colorVars["--color-icon-secondary"],
  },
  chevronGlyph: {
    width: "1em",
    height: "1em",
    fontSize: "inherit",
  },
  headerEndContent: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    marginInlineStart: "auto",
  },
  popoverChevron: {
    transform: "rotate(180deg)",
  },
  // Astryx's `popoverOverlap`, with the kit's `--anchor-*` for
  // `anchor-size()`: the panel covers the heading. `--_panel-overlap` is its
  // margin on the side facing the heading, which `NavHeadingMenu` sets.
  popoverOverlap: {
    minWidth: "calc(var(--anchor-width) + 16px)",
    "--_panel-overlap": "calc(-1 * var(--anchor-height) - 8px)",
    marginInlineStart: "-8px",
  },
});

interface TopNavHeadingCommonProps<M, R> {
  /** The product's or app's name. */
  readonly heading?: string | undefined;
  /** Before the heading, such as a `NavIcon` or an image. */
  readonly logo?: View.Input<M, R>;
  /** Names a linked logo that has no heading beside it. */
  readonly logoLabel?: string | undefined;
  /** A line above the heading. */
  readonly superheading?: string | undefined;
  /** A line below the heading. */
  readonly subheading?: string | undefined;
  readonly superheadingHref?: string | undefined;
  readonly subheadingHref?: string | undefined;
  /** At the heading's end, after the text. */
  readonly headerEndContent?: View.Input<M, R>;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface TopNavHeadingProps<
  M,
  R = never,
> extends TopNavHeadingCommonProps<M, R> {
  readonly headingHref?: string | undefined;
  readonly menu?: NavHeadingMenuProps<M, R> | undefined;
}

export const TopNavHeadingOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the link is an `<a>`.",
  },
} satisfies OmittedProps;

/**
 * A top nav's heading. Returns its root's builder: a link with
 * `headingHref`, the menu's wrapper with `menu`, else a `<div>`.
 */
export const TopNavHeading = <M, R = never>(
  h: Html.H<M>,
  props: TopNavHeadingProps<M, R>,
) => {
  const hasLogo = isRenderable(props.logo);
  const logo = hasLogo
    ? withStyleX(elementOf(h, "span"), [styles.logo]).children(props.logo)
    : null;
  const hasHeading = props.heading !== undefined && props.heading !== "";
  const endContent = isRenderable(props.headerEndContent)
    ? withStyleX(elementOf(h, "span"), [styles.headerEndContent]).children(
        props.headerEndContent,
      )
    : null;
  const root = <T extends "a" | "div" | "button">(
    element: ReturnType<typeof elementOf<M, T>>,
    look: stylex.StyleXArray<unknown>,
  ) =>
    withStyleX(withThemeProps(element, "top-nav-heading", {}), [
      styles.root,
      look,
      props.xstyle,
    ]);
  const hasLineLinks =
    props.superheadingHref !== undefined || props.subheadingHref !== undefined;
  const hasLinks = hasLineLinks || props.headingHref !== undefined;
  const linkedLogo =
    hasLogo && props.headingHref !== undefined
      ? withStyleX(elementOf(h, "a"), [
          styles.logo,
          focusOutlineStyles.focusVisible,
        ])
          .attr("href", props.headingHref)
          .attr("aria-label", props.logoLabel ?? props.heading)
          .children(props.logo)
      : logo;
  if (props.menu !== undefined && hasLinks) {
    return headingMenu<M, R>(h, {
      menu: props.menu,
      closeLabel:
        hasHeading || props.superheading || props.subheading
          ? undefined
          : "Close menu",
      hoverDelay: 0,
      defaultCloseOnClick: true,
      trigger: (trigger) =>
        root(elementOf(h, "div"), [
          hasLogo ? styles.columnsWithLogoAndMenu : styles.columnsWithMenu,
        ]).children(
          linkedLogo,
          navHeadingText(
            h,
            props,
            styles.textContainer,
            withStyleX(trigger({ element: elementOf(h, "button") }), [
              styles.chevron,
              navHeadingStyles.interactive,
              focusOutlineStyles.focusVisible,
            ])
              .attr(
                "aria-label",
                props.heading ? `${props.heading}, Open menu` : "Open menu",
              )
              .children(
                Icon(h, {
                  icon: "chevronDown",
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.chevronGlyph,
                }),
              ),
            "menu",
          ),
          endContent,
        ),
      heading: [logo, navHeadingText(h, props, styles.textContainer, null)],
    });
  }
  if (hasLineLinks) {
    return root(elementOf(h, "div"), [
      hasLogo ? styles.columnsWithLogoAndLinks : styles.columnsWithLinks,
    ]).children(
      linkedLogo,
      navHeadingText(h, props, styles.textContainer, null, "lines"),
      endContent,
    );
  }
  if (props.menu !== undefined) {
    const label = hasHeading
      ? `${props.heading ?? ""}, Open menu`
      : "Open menu";
    return headingMenu<M, R>(h, {
      menu: props.menu,
      closeLabel:
        hasHeading || props.superheading || props.subheading
          ? undefined
          : "Close menu",
      hoverDelay: 0,
      defaultCloseOnClick: true,
      panelStyle: styles.popoverOverlap,
      trigger: (trigger) =>
        root(trigger({ element: elementOf(h, "button") }), [
          hasLogo ? styles.columnsWithLogoAndMenu : styles.columnsWithMenu,
          navHeadingStyles.menuTrigger,
          focusOutlineStyles.focusVisible,
        ])
          .attr("aria-label", label)
          .children(
            logo,
            navHeadingText(
              h,
              props,
              styles.textContainer,
              withStyleX(elementOf(h, "span"), [
                styles.chevron,
                navHeadingStyles.interactive,
              ]).children(
                Icon(h, {
                  icon: "chevronDown",
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.chevronGlyph,
                }),
              ),
            ),
            endContent,
          ),
      heading: [
        logo,
        navHeadingText(
          h,
          props,
          styles.textContainer,
          Icon(h, {
            icon: "chevronDown",
            size: "sm",
            color: "secondary",
            xstyle: [
              styles.chevron,
              styles.chevronGlyph,
              styles.popoverChevron,
            ],
          }),
        ),
      ],
    });
  }
  const columns = hasHeading
    ? hasLogo
      ? styles.columnsWithLogo
      : styles.columnsText
    : null;
  if (!hasHeading) {
    return props.headingHref === undefined
      ? root(elementOf(h, "div"), [columns]).children(logo)
      : root(elementOf(h, "a"), [columns, navHeadingStyles.menuTrigger])
          .attr("href", props.headingHref)
          .attr("aria-label", props.logoLabel)
          .children(logo);
  }
  return props.headingHref === undefined
    ? root(elementOf(h, "div"), [columns]).children(
        logo,
        navHeadingText(h, props, styles.textContainer, null),
        endContent,
      )
    : root(elementOf(h, "a"), [columns, navHeadingStyles.menuTrigger])
        .attr("href", props.headingHref)
        .children(
          logo,
          navHeadingText(h, props, styles.textContainer, null),
          endContent,
        );
};
