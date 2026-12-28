// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ScrollableArea`, its look ported from Astryx 0.7.35
 * `ScrollableArea/ScrollableArea.tsx`, drawn on the kit's `ScrollArea`.
 *
 * The behavior is the kit's, as `effect/ui/kit/ScrollArea` documents it: it
 * measures the overflow, puts the viewport in the tab order while either
 * axis overflows, and hides the native scrollbars for its own, which the
 * pointer drags and presses. The port draws that scrollbar as an overlay
 * bar, a 7px thumb of `--color-neutral`, Astryx's native scrollbar color, on
 * a clear track; it takes no room from the content.
 *
 * Astryx's root is the viewport. The kit wraps the viewport in a root, which
 * takes the sizing, `isFullBleed`, the theme's class and `xstyle`; the
 * viewport fills it, takes the name, the role and the focus ring, and holds
 * the content box with the padding.
 *
 * Left out: `stickyContainment`, which serves Astryx's `Sticky`, not ported;
 * an axis that is not requested still scrolls under the kit, which sets
 * `overflow: scroll` on both; `overscroll="contain"` contains both axes
 * whether or not they overflow.
 */

import {
  containerPaddingBlockEndVarStyles,
  containerPaddingBlockStartVarStyles,
  containerPaddingInlineEndVarStyles,
  containerPaddingInlineStartVarStyles,
  paddingBlockEndStyles,
  paddingBlockStartStyles,
  paddingInlineEndStyles,
  paddingInlineStartStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitScrollArea from "effect/ui/kit/ScrollArea";
import type * as View from "effect/ui/View";

import {
  boxSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type ScrollableAreaAxis = "inline" | "block" | "both";

export type ScrollableAreaRole = "group" | "region";

export type ScrollableAreaOverscroll = "allow" | "contain";

/** The scrollbar's thickness: a 7px thumb inset 2px, as an overlay bar. */
const SCROLLBAR = 11;

// Copied from Astryx 0.7.35 `ScrollableArea/ScrollableArea.tsx`, the
// viewport's split between the kit's root and its viewport.
const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    maxInlineSize: "100%",
    maxBlockSize: "100%",
  },
  fullBleed: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    maxInlineSize:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
    marginBlockStart: {
      default: null,
      ":first-child": "calc(-1 * var(--container-padding-block-start, 0px))",
    },
    marginBlockEnd: {
      default: null,
      ":last-child": "calc(-1 * var(--container-padding-block-end, 0px))",
    },
  },
  viewport: {
    boxSizing: "border-box",
    flexGrow: 1,
    flexShrink: 1,
    minBlockSize: 0,
  },
  contain: {
    overscrollBehavior: "contain",
  },
  content: {
    boxSizing: "border-box",
    minInlineSize: "100%",
    minBlockSize: "100%",
  },
  contentWithInlineOverflow: {
    inlineSize: "max-content",
  },
  // Copied from Astryx 0.7.35 `Layout/containerBlockBleed.stylex.ts`, which
  // the package keeps private; `Table` reads it.
  publishBleed: {
    "--_container-bleed-block-start": {
      default: "0px",
      ":has(> [data-container-corner]:first-child)": {
        default: "var(--container-padding-block-start, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
    "--_container-bleed-block-end": {
      default: "0px",
      ":has(> [data-container-corner]:last-child)": {
        default: "var(--container-padding-block-end, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
  },
  scrollbarVertical: {
    width: SCROLLBAR,
  },
  scrollbarHorizontal: {
    height: SCROLLBAR,
  },
  thumb: {
    boxSizing: "border-box",
    backgroundColor: colorVars["--color-neutral"],
    backgroundClip: "content-box",
    borderRadius: SCROLLBAR,
    padding: 2,
  },
  thumbVertical: {
    width: "100%",
  },
  thumbHorizontal: {
    height: "100%",
  },
});

/** The props that draw the area, with Astryx's names and values. */
export interface ScrollableAreaLookProps {
  /** The logical axis or axes that scroll, `block` by default. */
  readonly axis?: ScrollableAreaAxis | undefined;
  /** The viewport's accessible name, read while it is in the tab order. */
  readonly label: string;
  /** The viewport's role, `group` by default. */
  readonly role?: ScrollableAreaRole | undefined;
  /** `contain` keeps a scroll at an edge from reaching the page. */
  readonly overscroll?: ScrollableAreaOverscroll | undefined;
  /** A number is pixels; a string is used as is. */
  readonly width?: SizeValue | undefined;
  readonly height?: SizeValue | undefined;
  readonly maxWidth?: SizeValue | undefined;
  readonly minHeight?: SizeValue | undefined;
  /** The content box's padding on every edge, `0` by default. */
  readonly padding?: SpacingStep | undefined;
  readonly paddingInline?: SpacingStep | undefined;
  readonly paddingInlineStart?: SpacingStep | undefined;
  readonly paddingInlineEnd?: SpacingStep | undefined;
  readonly paddingBlock?: SpacingStep | undefined;
  readonly paddingBlockStart?: SpacingStep | undefined;
  readonly paddingBlockEnd?: SpacingStep | undefined;
  /** Lets the area reach past its container's padding. */
  readonly isFullBleed?: boolean | undefined;
  /** StyleX styles merged after the area's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** Astryx's props, and the kit child's `key`, which tells two areas apart. */
export interface ScrollableAreaProps extends ScrollableAreaLookProps {
  readonly key?: string | undefined;
}

export const ScrollableAreaOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content box's children.",
  },
  stickyContainment: {
    rule: "out-of-scope",
    reason: "It serves Astryx's `Sticky`, which is not ported.",
  },
} satisfies OmittedProps;

/**
 * A scroll viewport over `children`, on the kit's `ScrollArea`. Returns the
 * kit's component, so chain nothing on it.
 */
export const ScrollableArea = <M, R = never>(
  h: Html.H<M>,
  props: ScrollableAreaProps,
  children: View.Input<M, R>,
) => scrollableAreaAround(h, props, { part: (viewport) => viewport }, children);

/**
 * `ScrollableArea` for a kit component that takes the scrolling element as a
 * part of its own, as `VirtualList` does: `viewport.part` applies that part.
 */
export const scrollableAreaAround = <M, R = never>(
  h: Html.H<M>,
  props: ScrollableAreaProps,
  viewport: {
    readonly part: (element: ElementOf<M, "div">) => ElementOf<M, "div">;
    readonly xstyle?: stylex.StyleXArray<unknown>;
  },
  children: View.Input<M, R>,
) => {
  const axis = props.axis ?? "block";
  const padding = props.padding ?? 0;
  // Most specific wins, per edge: edge prop, then axis prop, then `padding`.
  const inlineStart =
    props.paddingInlineStart ?? props.paddingInline ?? padding;
  const inlineEnd = props.paddingInlineEnd ?? props.paddingInline ?? padding;
  const blockStart = props.paddingBlockStart ?? props.paddingBlock ?? padding;
  const blockEnd = props.paddingBlockEnd ?? props.paddingBlock ?? padding;
  const scrollbarParts = (orientation: KitScrollArea.ScrollAreaOrientation) => {
    const isVertical = orientation === "vertical";
    return {
      orientation,
      element: withStyleX(elementOf(h, "div"), [
        isVertical ? styles.scrollbarVertical : styles.scrollbarHorizontal,
      ]),
      thumb: withStyleX(elementOf(h, "div"), [
        styles.thumb,
        isVertical ? styles.thumbVertical : styles.thumbHorizontal,
      ]),
    };
  };
  return KitScrollArea.ScrollArea(h, {
    key: props.key,
    view: (area) =>
      area
        .root(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "scrollable-area", { axis }),
            [
              styles.root,
              props.isFullBleed === true && styles.fullBleed,
              props.xstyle,
            ],
            boxSize(props),
          ),
        )
        .children(
          area
            .viewport(
              viewport.part(
                withStyleX(elementOf(h, "div"), [
                  styles.viewport,
                  focusOutlineStyles.focusVisible,
                  props.overscroll === "contain" && styles.contain,
                  viewport.xstyle,
                ])
                  .attr("role", props.role ?? "group")
                  .attr("aria-label", props.label),
              ),
            )
            .children(
              area
                .content(
                  withStyleX(elementOf(h, "div"), [
                    styles.content,
                    axis !== "block" && styles.contentWithInlineOverflow,
                    paddingInlineStartStyles[inlineStart],
                    paddingInlineEndStyles[inlineEnd],
                    paddingBlockStartStyles[blockStart],
                    paddingBlockEndStyles[blockEnd],
                    containerPaddingInlineStartVarStyles[inlineStart],
                    containerPaddingInlineEndVarStyles[inlineEnd],
                    containerPaddingBlockStartVarStyles[blockStart],
                    containerPaddingBlockEndVarStyles[blockEnd],
                    styles.publishBleed,
                  ]),
                )
                .children(children),
            ),
          area.scrollbar(scrollbarParts("vertical")),
          area.scrollbar(scrollbarParts("horizontal")),
          area.corner(elementOf(h, "div")),
        ),
  });
};
