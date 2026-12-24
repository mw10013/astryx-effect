// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavHeading`, ported from Astryx 0.7.35
 * `TopNav/TopNavHeading.tsx` to an Effect UI view function: the product's
 * name at the start of a `TopNav`, with an optional logo, a line above and a
 * line below it, and end content. The styles are copied, since Astryx keeps
 * them private.
 *
 * With `headingHref` the whole heading is a link; a logo alone, without
 * `heading`, is named by `logoLabel`. With `menu` the whole heading opens a
 * `NavHeadingMenu`, as Astryx's does without hrefs: the heading is the kit
 * menu's trigger, a button named `<heading>, Open menu`, with Astryx's
 * chevron after the heading. The open panel covers the heading and repeats
 * it, and picking a row closes it.
 *
 * Left out: the links on its lines, a menu beside `headingHref`, and a
 * router's link component (see `TopNavHeadingOmittedProps`); the chevron as
 * a button of its own inside the heading, since the kit's trigger is the
 * whole heading; the drawer look inside a mobile `TopNav`.
 */

import {
  colorVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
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
  columnsWithLogoAndMenu: {
    gridTemplateColumns: `auto minmax(calc(${spacingVars["--spacing-7"]} + ${spacingVars["--spacing-1"]}), 1fr)`,
  },
  columnsWithMenu: {
    gridTemplateColumns: `minmax(calc(${spacingVars["--spacing-7"]} + ${spacingVars["--spacing-1"]}), 1fr)`,
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: fontWeightVars["--font-weight-normal"],
    textAlign: "start",
    ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
      "@media (hover: hover)": {
        backgroundColor: colorVars["--color-overlay-hover"],
      },
    },
  },
  menuTrigger: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: fontWeightVars["--font-weight-normal"],
    textAlign: "start",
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
  superheading: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    textDecoration: "none",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  heading: {
    fontSize: typeScaleVars["--text-large-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-large-leading"],
    color: colorVars["--color-text-primary"],
    textDecoration: "none",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  subheading: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    textDecoration: "none",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  headingRow: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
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

/** Astryx's `isRenderable`: no nullish, boolean or empty-string content. */
const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  typeof content !== "boolean" &&
  content !== "";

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
  /** At the heading's end, after the text. */
  readonly headerEndContent?: View.Input<M, R>;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** A heading that is a link, or one that opens a menu, never both. */
export type TopNavHeadingProps<M, R = never> = TopNavHeadingCommonProps<M, R> &
  (
    | {
        /** Makes the whole heading a link. */
        readonly headingHref?: string | undefined;
        readonly menu?: undefined;
      }
    | {
        readonly headingHref?: undefined;
        /** The rows the whole heading opens, a `NavHeadingMenu`. */
        readonly menu: NavHeadingMenuProps;
      }
  );

export const TopNavHeadingOmittedProps = {
  superheadingHref: {
    rule: "out-of-scope",
    reason: "A link on the line above, beside a heading that is not one link.",
  },
  subheadingHref: {
    rule: "out-of-scope",
    reason: "A link on the line below, beside a heading that is not one link.",
  },
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the link is an `<a>`.",
  },
} satisfies OmittedProps;

const lines = <M, R>(
  h: Html.H<M>,
  props: TopNavHeadingCommonProps<M, R>,
  chevron: View.Content<M, R> | null,
) =>
  withStyleX(elementOf(h, "span"), [styles.textContainer]).children(
    props.superheading === undefined || props.superheading === ""
      ? null
      : withStyleX(elementOf(h, "span"), [styles.superheading]).children(
          props.superheading,
        ),
    withStyleX(elementOf(h, "span"), [styles.headingRow]).children(
      withStyleX(elementOf(h, "span"), [styles.heading]).children(
        props.heading ?? "",
      ),
      chevron,
    ),
    props.subheading === undefined || props.subheading === ""
      ? null
      : withStyleX(elementOf(h, "span"), [styles.subheading]).children(
          props.subheading,
        ),
  );

/**
 * A top nav's heading. Returns its root's builder: a link with
 * `headingHref`, the menu's wrapper with `menu`, else a `<div>`.
 */
export const TopNavHeading = <M, R = never>(
  h: Html.H<M>,
  props: TopNavHeadingProps<M, R>,
) => {
  const hasLogo = isDrawn(props.logo);
  const logo = hasLogo
    ? withStyleX(elementOf(h, "span"), [styles.logo]).children(props.logo)
    : null;
  const hasHeading = props.heading !== undefined && props.heading !== "";
  const endContent = isDrawn(props.headerEndContent)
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
  if (props.menu !== undefined) {
    const label = hasHeading
      ? `${props.heading ?? ""}, Open menu`
      : "Open menu";
    return headingMenu<M, R>(h, {
      menu: props.menu,
      hoverDelay: 0,
      defaultCloseOnClick: true,
      panelStyle: styles.popoverOverlap,
      trigger: (trigger) =>
        root(trigger({ element: elementOf(h, "button") }), [
          hasLogo ? styles.columnsWithLogoAndMenu : styles.columnsWithMenu,
          styles.menuTrigger,
          focusOutlineStyles.focusVisible,
        ])
          .attr("aria-label", label)
          .children(
            logo,
            lines(
              h,
              props,
              withStyleX(elementOf(h, "span"), [
                styles.chevron,
                styles.interactive,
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
        lines(
          h,
          props,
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
      : root(elementOf(h, "a"), [columns, styles.menuTrigger])
          .attr("href", props.headingHref)
          .attr("aria-label", props.logoLabel)
          .children(logo);
  }
  return props.headingHref === undefined
    ? root(elementOf(h, "div"), [columns]).children(
        logo,
        lines(h, props, null),
        endContent,
      )
    : root(elementOf(h, "a"), [columns, styles.menuTrigger])
        .attr("href", props.headingHref)
        .children(logo, lines(h, props, null), endContent);
};
