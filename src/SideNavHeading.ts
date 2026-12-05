// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavHeading`, ported from Astryx 0.7.19
 * `SideNav/SideNavHeading.tsx` to an Effect UI view function: the product's
 * name at the top of a `SideNav`, with an optional icon, a line above and a
 * line below it, and end content. With `headingHref` the whole heading is a
 * link; beside end content, the link stops before it. The styles are copied,
 * since Astryx keeps them private.
 *
 * On a collapsed `SideNav`'s rail, which the nav's `data-collapsed` drives
 * in CSS, the heading draws its icon alone, its text visually hidden so it
 * still names the link; without an icon it is not drawn.
 *
 * Left out: the heading's menu and the links on its lines (see
 * `SideNavHeadingOmittedProps`); the rail icon's tooltip; the touch press.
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

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { sideNavMarker } from "./sideNavMarker.stylex.ts";

// Copied from Astryx 0.7.19 `SideNav/SideNavHeading.tsx`. On the rail the
// heading draws its icon alone, centred, with its text visually hidden so
// it still names the link; without an icon it is not on the rail.
const styles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
    gap: spacingVars["--spacing-2"],
    minHeight: spacingVars["--spacing-8"],
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
    },
    paddingInlineEnd: spacingVars["--spacing-2"],
    paddingBlock: 0,
    boxSizing: "border-box",
    textDecoration: "none",
    color: "inherit",
    cursor: "default",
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
  icon: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    position: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "absolute",
    },
    width: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 1,
    },
    height: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 1,
    },
    margin: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: -1,
    },
    overflow: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "hidden",
    },
    clipPath: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "inset(50%)",
    },
    whiteSpace: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "nowrap",
    },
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
  linkBesideEndContent: {
    display: "flex",
    alignItems: "center",
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flexGrow: 1,
    minWidth: 0,
    textDecoration: "none",
    color: "inherit",
  },
  headerEndContent: {
    flexShrink: 0,
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
    marginInlineStart: "auto",
  },
});

// Astryx's `rootCollapsed`: a linked heading drops its inline padding on
// the rail. A heading without an icon is not on the rail.
const railStyles = stylex.create({
  link: {
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    paddingInlineEnd: {
      default: spacingVars["--spacing-2"],
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
  },
  withoutIcon: {
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
  },
});

/** Astryx's `isRenderable`: no nullish, boolean or empty-string content. */
const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  typeof content !== "boolean" &&
  content !== "";

export interface SideNavHeadingProps<M, R = never> {
  /** The product's or app's name. */
  readonly heading: string;
  /** Makes the whole heading a link. */
  readonly headingHref?: string | undefined;
  /** The product's or app's icon, such as a `NavIcon`. */
  readonly icon?: View.Input<M, R>;
  /** A line above the heading. */
  readonly superheading?: string | undefined;
  /** A line below the heading. */
  readonly subheading?: string | undefined;
  /** At the heading's end, after the text. */
  readonly headerEndContent?: View.Input<M, R>;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SideNavHeadingOmittedProps = {
  menu: {
    rule: "out-of-scope",
    reason:
      "A menu in a popover the heading opens on hover and press, with its chevron.",
  },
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

/**
 * A side nav's heading. Returns its root's builder, a link with
 * `headingHref` and no end content, with every part drawn; chain attributes
 * on it, not children.
 */
export const SideNavHeading = <M, R = never>(
  h: Html.H<M>,
  props: SideNavHeadingProps<M, R>,
) => {
  const icon = isDrawn(props.icon)
    ? withStyleX(elementOf(h, "span"), [styles.icon]).children(props.icon)
    : null;
  const text = withStyleX(elementOf(h, "span"), [
    styles.textContainer,
  ]).children(
    props.superheading === undefined || props.superheading === ""
      ? null
      : withStyleX(elementOf(h, "span"), [styles.superheading]).children(
          props.superheading,
        ),
    withStyleX(elementOf(h, "span"), [styles.headingRow]).children(
      withStyleX(elementOf(h, "span"), [styles.heading]).children(
        props.heading,
      ),
    ),
    props.subheading === undefined || props.subheading === ""
      ? null
      : withStyleX(elementOf(h, "span"), [styles.subheading]).children(
          props.subheading,
        ),
  );
  const endContent = isDrawn(props.headerEndContent)
    ? withStyleX(elementOf(h, "span"), [styles.headerEndContent]).children(
        props.headerEndContent,
      )
    : null;
  const root = <T extends "a" | "div">(
    tag: T,
    look: stylex.StyleXArray<unknown>,
  ) =>
    withStyleX(withThemeProps(elementOf(h, tag), "side-nav-heading", {}), [
      look,
      icon === null && railStyles.withoutIcon,
      props.xstyle,
    ]);
  if (props.headingHref === undefined)
    return root("div", [styles.root]).children(icon, text, endContent);
  if (endContent === null)
    return root("a", [
      focusOutlineStyles.focusVisible,
      styles.root,
      styles.menuTrigger,
      railStyles.link,
    ])
      .attr("href", props.headingHref)
      .children(icon, text);
  return root("div", [styles.root, railStyles.link]).children(
    withStyleX(elementOf(h, "a"), [
      focusOutlineStyles.focusVisible,
      styles.linkBesideEndContent,
      styles.menuTrigger,
    ])
      .attr("href", props.headingHref)
      .children(icon, text),
    endContent,
  );
};
