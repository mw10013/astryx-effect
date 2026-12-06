// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNav`, ported from Astryx 0.7.19 `TopNav/TopNav.tsx` to an
 * Effect UI view function: a `navigation` landmark of slots, the `heading`
 * at the start, then `startContent`, an optional `centerContent` kept at the
 * bar's middle, and `endContent` at the end. The styles are copied, since
 * Astryx keeps them private.
 *
 * The bar wraps when its regions do not fit one row, so at a phone's width
 * the end region moves to a second line and nothing leaves the screen.
 *
 * Left out: the phone bar and drawer an `AppShell` puts the bar in below its
 * breakpoint, which keep the heading and end content and move the items into
 * a drawer behind a menu button; `children` as an alias of `startContent`
 * (see `TopNavOmittedProps`).
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.19 `TopNav/TopNav.tsx`, the full bar.
const styles = stylex.create({
  base: {
    alignItems: "center",
    width: "100%",
    padding: spacingVars["--spacing-2"],
    boxSizing: "border-box",
  },
  baseFlex: {
    display: "flex",
    flexWrap: "wrap",
  },
  baseThreeRegion: {
    display: "flex",
    flexWrap: "wrap",
  },
  leftSection: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-4"],
    flex: "1 1 0%",
    minWidth: stylex.firstThatWorks("fit-content", "-webkit-fit-content"),
  },
  heading: {
    display: "flex",
    alignItems: "center",
    flexShrink: 1,
  },
  startContent: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  centerContent: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    flexGrow: 1000,
    flexShrink: 1,
    flexBasis: "min-content",
    minWidth: 0,
    maxWidth: "max-content",
  },
  rightSection: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacingVars["--spacing-1"],
    flex: "1 1 0%",
    minWidth: stylex.firstThatWorks("fit-content", "-webkit-fit-content"),
  },
  endContent: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
    marginInlineStart: "auto",
    minWidth: stylex.firstThatWorks("fit-content", "-webkit-fit-content"),
    maxWidth: "100%",
  },
});

/** Astryx's `isRenderable`: no nullish, boolean or empty-string content. */
const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  typeof content !== "boolean" &&
  content !== "";

export interface TopNavProps<M, R = never> {
  /** At the bar's start, typically a `TopNavHeading`. */
  readonly heading?: View.Input<M, R>;
  /** After the heading, typically `TopNavItem`s. */
  readonly startContent?: View.Input<M, R>;
  /** Kept at the bar's middle while the regions fit one row. */
  readonly centerContent?: View.Input<M, R>;
  /** At the bar's end, such as search, account and sign out. */
  readonly endContent?: View.Input<M, R>;
  /** The landmark's name; `Top navigation` by default. */
  readonly label?: string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TopNavOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "An alias of `startContent` for React's children pattern; pass `startContent`.",
  },
} satisfies OmittedProps;

/** A top navigation bar. Returns the `<nav>`'s builder with its slots drawn. */
export const TopNav = <M, R = never>(
  h: Html.H<M>,
  props: TopNavProps<M, R>,
) => {
  const hasCenter = isDrawn(props.centerContent);
  const region = (look: stylex.StyleXStyles) =>
    withStyleX(elementOf(h, "div"), [look]);
  return withStyleX(withThemeProps(elementOf(h, "nav"), "top-nav", {}), [
    styles.base,
    hasCenter ? styles.baseThreeRegion : styles.baseFlex,
    props.xstyle,
  ])
    .attr("role", "navigation")
    .attr("aria-label", props.label ?? "Top navigation")
    .children(
      region(styles.leftSection).children(
        isDrawn(props.heading)
          ? region(styles.heading).children(props.heading)
          : null,
        isDrawn(props.startContent)
          ? region(styles.startContent).children(props.startContent)
          : null,
      ),
      hasCenter
        ? region(styles.centerContent).children(props.centerContent)
        : null,
      hasCenter
        ? region(styles.rightSection).children(props.endContent)
        : isDrawn(props.endContent)
          ? region(styles.endContent).children(props.endContent)
          : null,
    );
};
