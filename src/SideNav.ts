// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNav`, ported from Astryx 0.7.19 `SideNav/SideNav.tsx` to an
 * Effect UI view function: a 260px `navigation` landmark named "Side
 * navigation", with `header` and `topContent` above the items, the items in
 * a region that scrolls on its own, and `footer` and `footerIcons` below
 * them. Its styles are copied, since Astryx keeps them private. Draw its rows
 * with `SideNavItem`.
 *
 * Left out: the collapse to an icon rail, with its toggle, motion and focus
 * moves; the resize handle; the phone drawer and top bar an `AppShell` draws
 * it as below its breakpoint (see `SideNavOmittedProps`); the small size
 * `footerIcons` hands its icon buttons, which the caller sets on each.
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

// Copied from Astryx 0.7.19 `SideNav/SideNav.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    width: 260,
    backgroundColor: "inherit",
    boxSizing: "border-box",
    overflow: "hidden",
  },
  stickyTop: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    position: "sticky",
    top: 0,
    zIndex: 1,
    backgroundColor: "inherit",
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    gap: spacingVars["--spacing-2"],
  },
  topContent: {},
  scrollable: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    paddingInline: spacingVars["--spacing-2"],
  },
  scrollableNoTop: {
    paddingBlockStart: spacingVars["--spacing-2"],
  },
  scrollableWithTop: {
    paddingBlockStart: spacingVars["--spacing-1"],
  },
  scrollableNoBottom: {
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  scrollableWithBottom: {
    paddingBlockEnd: spacingVars["--spacing-1"],
  },
  stickyBottom: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    marginTop: "auto",
    position: "sticky",
    bottom: 0,
    backgroundColor: "inherit",
    gap: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    paddingBlockStart: spacingVars["--spacing-1"],
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  footerRow: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
});

/** Astryx's `isRenderable`: no nullish, boolean or empty-string content. */
const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  typeof content !== "boolean" &&
  content !== "";

export interface SideNavProps<M, R = never> {
  /** The items, in the region that scrolls. */
  readonly children?: View.Input<M, R>;
  /** Above the items, such as a product name. */
  readonly header?: View.Input<M, R>;
  /** Below the header, such as a create button. */
  readonly topContent?: View.Input<M, R>;
  /** Below the items, above the icon row. */
  readonly footer?: View.Input<M, R>;
  /** A row of icon buttons at the bottom. */
  readonly footerIcons?: View.Input<M, R>;
  /** StyleX styles merged after the nav's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SideNavOmittedProps = {
  collapsible: {
    rule: "out-of-scope",
    reason:
      "The collapse to an icon rail, with its toggle, motion and focus moves.",
  },
  resizable: {
    rule: "out-of-scope",
    reason: "The drag handle that resizes the nav, with its saved width.",
  },
  handleRef: {
    rule: "react-runtime",
    reason: "A deprecated React ref to the collapse state.",
  },
} satisfies OmittedProps;

/**
 * A side navigation landmark with Astryx's look. Returns the `<nav>`'s
 * builder with every region drawn; chain attributes on it, not children.
 */
export const SideNav = <M, R = never>(
  h: Html.H<M>,
  props: SideNavProps<M, R>,
) => {
  const hasTopContent = isDrawn(props.topContent);
  const hasFooterIcons = isDrawn(props.footerIcons);
  const hasStickyTop = isDrawn(props.header) || hasTopContent;
  const hasStickyBottom = isDrawn(props.footer) || hasFooterIcons;
  return withStyleX(withThemeProps(elementOf(h, "nav"), "side-nav", {}), [
    styles.root,
    props.xstyle,
  ])
    .attr("role", "navigation")
    .attr("aria-label", "Side navigation")
    .children(
      hasStickyTop
        ? withStyleX(elementOf(h, "div"), [styles.stickyTop]).children(
            props.header,
            hasTopContent
              ? withStyleX(elementOf(h, "div"), [styles.topContent]).children(
                  props.topContent,
                )
              : null,
          )
        : null,
      withStyleX(elementOf(h, "div"), [
        styles.scrollable,
        hasStickyTop ? styles.scrollableWithTop : styles.scrollableNoTop,
        hasStickyBottom
          ? styles.scrollableWithBottom
          : styles.scrollableNoBottom,
      ]).children(props.children),
      hasStickyBottom
        ? withStyleX(elementOf(h, "div"), [styles.stickyBottom]).children(
            props.footer,
            hasFooterIcons
              ? withStyleX(elementOf(h, "div"), [styles.footerRow]).children(
                  props.footerIcons,
                )
              : null,
          )
        : null,
    );
};
