// Copyright (c) Meta Platforms, Inc. and affiliates.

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

import { elementOf, withStyleX } from "./internal.ts";
import { Link } from "./Link.ts";

// Copied from Astryx 0.7.35 `SideNav/SideNavHeading.tsx` and
// `TopNav/TopNavHeading.tsx`, which hold the same rules.
export const navHeadingStyles = stylex.create({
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
});

export const navHeadingText = <M, R = never>(
  h: Html.H<M>,
  props: {
    readonly heading?: string | undefined;
    readonly superheading?: string | undefined;
    readonly subheading?: string | undefined;
    readonly headingHref?: string | undefined;
    readonly superheadingHref?: string | undefined;
    readonly subheadingHref?: string | undefined;
  },
  textStyle: stylex.StyleXStyles,
  chevron: View.Content<M, R> | null,
  links?: "lines" | "menu",
) => {
  const line = (part: "superheading" | "heading" | "subheading") => {
    const text = props[part];
    if (text === undefined || text === "") return null;
    const style = navHeadingStyles[part];
    const href = props[`${part}Href`];
    if (links === undefined || href === undefined)
      return withStyleX(elementOf(h, "span"), [style]).children(text);
    if (part === "heading" && links === "menu")
      return withStyleX(elementOf(h, "a"), [
        style,
        focusOutlineStyles.focusVisible,
      ])
        .attr("href", href)
        .children(text);
    return Link(
      h,
      part === "heading"
        ? { href, color: "primary", weight: "semibold" }
        : { href, color: "secondary", size: "xsm" },
      text,
    );
  };
  return withStyleX(elementOf(h, "span"), [textStyle]).children(
    line("superheading"),
    withStyleX(elementOf(h, "span"), [navHeadingStyles.headingRow]).children(
      line("heading"),
      chevron,
    ),
    line("subheading"),
  );
};
