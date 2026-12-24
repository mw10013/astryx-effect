// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNav`, ported from Astryx 0.7.23 `TopNav/TopNav.tsx` to an
 * Effect UI view function: a `navigation` landmark of slots, the `heading`
 * at the start, then `startContent`, an optional `centerContent` kept at the
 * bar's middle, and `endContent` at the end. The styles are copied, since
 * Astryx keeps them private.
 *
 * The bar wraps when its regions do not fit one row, so at a phone's width
 * outside an `AppShell` the end region moves to a second line and nothing
 * leaves the screen.
 *
 * `renderMode` is the piece to draw, which Astryx's `AppShell` hands its
 * `TopNav` through React context and this folder's `AppShell` hands the
 * `topNav` function it calls: `default`, the full bar; below the shell's point
 * `mobile-bar`, the heading and end content, after which the shell draws its
 * menu button; and in the drawer, `drawer-header`, the heading, and
 * `drawer-content`, the start and center items in a column, or nothing when
 * there are none. Pass the same mode to each `TopNavItem`, which draws as a
 * drawer row in `drawer-content`. Until the shell reads the width, its
 * `--_astryx-top-nav-region-display` hides the full bar's start and center
 * items below the point, as Astryx's unread rule does.
 *
 * Left out: `children` as an alias of `startContent` (see
 * `TopNavOmittedProps`); a text heading's own direction in the phone bar.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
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

/**
 * The piece of a `TopNav` to draw, which an `AppShell` names when it calls
 * its `topNav` function: Astryx's `TopNavRenderMode`, with its `drawer` split
 * into the drawer's header and its content, as `SideNavRenderMode` is.
 */
export type TopNavRenderMode =
  | "default"
  | "mobile-bar"
  | "drawer-header"
  | "drawer-content";

// Copied from Astryx 0.7.23 `TopNav/TopNav.tsx`, the full bar.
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
  // Astryx's mobile bar and drawer, from the same file.
  mobileBar: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    padding: spacingVars["--spacing-2"],
    boxSizing: "border-box",
  },
  mobileBarHeading: {
    display: "flex",
    alignItems: "center",
    flex: "0 1 auto",
    minWidth: 0,
  },
  mobileBarHeadingText: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  mobileBarEnd: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
    marginInlineStart: "auto",
    maxWidth: "100%",
  },
  drawerItems: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
  // An `AppShell` that takes the phone bar hides these regions below its
  // point until it reads the width.
  shellRegion: {
    display: "var(--_astryx-top-nav-region-display, flex)",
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
  /** The piece to draw, `default` by default; an `AppShell` names it. */
  readonly renderMode?: TopNavRenderMode | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TopNavOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "An alias of `startContent` for React's children pattern; pass `startContent`.",
  },
} satisfies OmittedProps;

/**
 * A top navigation bar, or the piece of it `renderMode` names. Returns the
 * `<nav>`'s builder with its slots drawn; in the drawer, the heading, or the
 * items' column, or `undefined` when the piece is empty.
 */
export function TopNav<M, R = never>(
  h: Html.H<M>,
  props: TopNavProps<M, R> & {
    readonly renderMode?: "default" | "mobile-bar" | undefined;
  },
): ElementOf<M, "nav">;
export function TopNav<M, R = never>(
  h: Html.H<M>,
  props: TopNavProps<M, R>,
): View.Input<M, R> | undefined;
export function TopNav<M, R = never>(
  h: Html.H<M>,
  props: TopNavProps<M, R>,
): View.Input<M, R> | undefined {
  const hasCenter = isDrawn(props.centerContent);
  const hasStart = isDrawn(props.startContent);
  const region = (look: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), look);
  if (props.renderMode === "drawer-header")
    return isDrawn(props.heading) ? props.heading : undefined;
  if (props.renderMode === "drawer-content")
    return hasStart || hasCenter
      ? region(styles.drawerItems).children(
          props.startContent,
          props.centerContent,
        )
      : undefined;
  if (props.renderMode === "mobile-bar")
    return withStyleX(
      withThemeProps(elementOf(h, "nav"), "top-nav", { mode: "mobile-bar" }),
      [styles.mobileBar, props.xstyle],
    )
      .attr("role", "navigation")
      .attr("aria-label", props.label ?? "Top navigation")
      .children(
        isDrawn(props.heading)
          ? region(styles.mobileBarHeading).children(
              typeof props.heading === "string"
                ? region(styles.mobileBarHeadingText).children(props.heading)
                : props.heading,
            )
          : null,
        region(styles.mobileBarEnd).children(props.endContent),
      );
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
        hasStart
          ? region([styles.startContent, styles.shellRegion])
              .key("start")
              .children(props.startContent)
          : null,
      ),
      hasCenter
        ? region([styles.centerContent, styles.shellRegion])
            .key("center")
            .children(props.centerContent)
        : null,
      hasCenter
        ? region(styles.rightSection).key("end").children(props.endContent)
        : isDrawn(props.endContent)
          ? region(styles.endContent).key("end").children(props.endContent)
          : null,
    );
}
