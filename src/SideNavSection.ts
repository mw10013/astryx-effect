// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavSection`, ported from Astryx 0.7.19
 * `SideNav/SideNavSection.tsx` to an Effect UI view function: a `group` of
 * `SideNav` rows named by its title, with an optional subtitle and end
 * content in the header. A hidden header stays in the page for assistive
 * technology, visually hidden, and its end content leaves the tab order. The
 * styles are copied, since Astryx keeps them private.
 *
 * On a collapsed `SideNav`'s rail, which the nav's `data-collapsed` drives
 * in CSS, the header is visually hidden and its end content not drawn.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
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
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

// Copied from Astryx 0.7.19 `SideNav/SideNavSection.tsx`. On the rail the
// header is visually hidden, as Astryx hides it while collapsed.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    paddingBlock: spacingVars["--spacing-1"],
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingInline: {
      default: spacingVars["--spacing-2"],
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    paddingBlock: {
      default: spacingVars["--spacing-1"],
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    cursor: "default",
    userSelect: "none",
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
    clip: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        "rect(0, 0, 0, 0)",
    },
    whiteSpace: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "nowrap",
    },
    insetBlockStart: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    insetInlineStart: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    pointerEvents: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
  },
  titleContainer: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  subtitle: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  endContent: {
    flexShrink: 0,
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
  },
  items: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
});

/** Astryx's `isRenderable`: no nullish, boolean or empty-string content. */
const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  typeof content !== "boolean" &&
  content !== "";

export interface SideNavSectionProps<M, R = never> {
  /** Names the group, in the header. */
  readonly title: string;
  readonly subtitle?: string | undefined;
  /** The section's rows. */
  readonly children?: View.Input<M, R>;
  /** At the header's end, after the title. */
  readonly endContent?: View.Input<M, R>;
  /** Hides the header visually; it still names the group. */
  readonly isHeaderHidden?: boolean | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SideNavSectionOmittedProps = {} satisfies OmittedProps;

/**
 * A titled group of side nav rows. Returns the group's builder with the
 * header and rows drawn; chain attributes on it, not children.
 */
export const SideNavSection = <M, R = never>(
  h: Html.H<M>,
  props: SideNavSectionProps<M, R>,
) => {
  const titleId = h.id("side-nav-section-title", props.title);
  const isHidden = props.isHeaderHidden === true;
  const header = [
    withStyleX(elementOf(h, "span"), [styles.titleContainer]).children(
      withStyleX(elementOf(h, "span"), [styles.title])
        .attr("id", titleId)
        .children(props.title),
      props.subtitle === undefined || props.subtitle === ""
        ? null
        : withStyleX(elementOf(h, "span"), [styles.subtitle]).children(
            props.subtitle,
          ),
    ),
    isDrawn(props.endContent)
      ? withStyleX(elementOf(h, "span"), [styles.endContent])
          .attr("inert", isHidden ? "" : undefined)
          .children(props.endContent)
      : null,
  ];
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "side-nav-section", {}),
    [styles.root, props.xstyle],
  )
    .attr("role", "group")
    .attr("aria-labelledby", titleId)
    .children(
      withStyleX(elementOf(h, "div"), [
        isHidden ? visuallyHiddenStyles.visuallyHidden : styles.header,
      ]).children(...header),
      withStyleX(elementOf(h, "div"), [styles.items]).children(props.children),
    );
};
