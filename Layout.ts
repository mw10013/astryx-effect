// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Layout`, `LayoutHeader`, `LayoutContent` and `LayoutFooter`,
 * ported from Astryx 0.7.17 `Layout/*.tsx` to Effect UI view functions. The
 * padding and stack styles are Astryx's exported ones; the regions' styles
 * are copied from those files, which keep them private.
 *
 * Astryx's `LayoutContent` reads from a React context which slots its
 * `Layout` holds. Here `Layout` publishes the outer padding to use instead
 * of the inner one, on the side that has no header or footer, as a CSS
 * variable the content reads. A content always uses the outer inline
 * padding, as Astryx's does without side panels.
 *
 * Left out: the scroll region's role and label that `LayoutContent` adds
 * while it overflows; the block bleed and corner variables a `Table` reads;
 * the `data-container` attribute naming the container a region sits in,
 * which the theme does not read.
 */

import {
  containerPaddingBlockEndVarStyles,
  containerPaddingBlockStartVarStyles,
  containerPaddingInlineVarStyles,
  layoutPaddingOuterXVarStyles,
  layoutPaddingOuterYVarStyles,
  paddingBlockEndStyles,
  paddingStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import { type SpacingStep, stack } from "@astryxdesign/core/Stack/stack.stylex";
import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layoutFooterMarker, layoutHeaderMarker } from "./layoutEdges.stylex";

export type LayoutHeight = "fill" | "auto";

const SP4 = spacingVars["--spacing-4"];
const OUTER_X = `var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, ${SP4}))`;
const OUTER_Y = `var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, ${SP4}))`;
const INNER_Y = `var(--layout-padding-inner-y, ${SP4})`;
// Content's block padding: none beside a header or footer without a divider,
// the outer padding where there is none, and the inner padding otherwise.
const CONTENT_START = `var(--_layout-flush-block-start, var(--_layout-edge-block-start, ${INNER_Y}))`;
const CONTENT_END = `var(--_layout-flush-block-end, var(--_layout-edge-block-end, ${INNER_Y}))`;

// Copied from Astryx 0.7.17 `Layout/Layout.tsx`, with the edge variables
// that stand in for `LayoutContent`'s slot context.
const layoutStyles = stylex.create({
  layoutOuter: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    marginBlockStart: "calc(-1 * var(--container-padding-block-start, 0px))",
    marginBlockEnd: "calc(-1 * var(--container-padding-block-end, 0px))",
  },
  layoutInner: {
    "--container-padding-inline-start": "0px",
    "--container-padding-inline-end": "0px",
    "--container-padding-block-start": "0px",
    "--container-padding-block-end": "0px",
    "--layout-content-width": "initial",
    "--layout-alignment-width": "100cqi",
    "--layout-padding-own-outer-x": "initial",
    "--layout-padding-own-outer-y": "initial",
    "--_layout-flush-block-start": "initial",
    "--_layout-flush-block-end": "initial",
    "--_layout-edge-block-start": "initial",
    "--_layout-edge-block-end": "initial",
  },
  fill: {
    height:
      "calc(100% + var(--container-padding-block-start, 0px) + var(--container-padding-block-end, 0px))",
    maxHeight: "var(--container-max-height, none)",
  },
  auto: {
    minHeight: "100%",
  },
  middle: {
    flex: 1,
    minHeight: 0,
    "--_layout-flush-block-start": {
      default: null,
      [stylex.when.siblingBefore(":not([data-divider])", layoutHeaderMarker)]:
        "0px",
    },
    "--_layout-flush-block-end": {
      default: null,
      [stylex.when.siblingAfter(":not([data-divider])", layoutFooterMarker)]:
        "0px",
    },
  },
  noHeader: { "--_layout-edge-block-start": OUTER_Y },
  noFooter: { "--_layout-edge-block-end": OUTER_Y },
  fullBleed: {
    "--layout-padding-own-outer-x": "0px",
    "--layout-padding-own-outer-y": "0px",
  },
});

// Copied from Astryx 0.7.17 `Layout/LayoutHeader.tsx` and
// `Layout/LayoutFooter.tsx`.
const edgeStyles = stylex.create({
  edge: {
    flexShrink: 0,
  },
  headerInner: {
    boxSizing: "border-box",
    maxWidth: "var(--layout-content-width, none)",
    marginInline: "auto",
    paddingInlineStart: OUTER_X,
    paddingInlineEnd: OUTER_X,
    paddingBlockStart: OUTER_Y,
    paddingBlockEnd: INNER_Y,
    "--container-padding-inline-start": OUTER_X,
    "--container-padding-inline-end": OUTER_X,
    "--container-padding-block-start": OUTER_Y,
    "--container-padding-block-end": INNER_Y,
  },
  footerInner: {
    boxSizing: "border-box",
    maxWidth: "var(--layout-content-width, none)",
    marginInline: "auto",
    paddingInlineStart: OUTER_X,
    paddingInlineEnd: OUTER_X,
    paddingBlockStart: INNER_Y,
    paddingBlockEnd: OUTER_Y,
    "--container-padding-inline-start": OUTER_X,
    "--container-padding-inline-end": OUTER_X,
    "--container-padding-block-start": INNER_Y,
    "--container-padding-block-end": OUTER_Y,
  },
  fullBleed: {
    paddingInlineStart: 0,
    paddingInlineEnd: 0,
    paddingBlockStart: 0,
    paddingBlockEnd: 0,
    "--container-padding-inline-start": "0px",
    "--container-padding-inline-end": "0px",
    "--container-padding-block-start": "0px",
    "--container-padding-block-end": "0px",
  },
  headerDivider: {
    borderBlockEndWidth: 1,
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  footerDivider: {
    borderBlockStartWidth: 1,
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border"],
  },
});

// Copied from Astryx 0.7.17 `Layout/LayoutContent.tsx`.
const contentStyles = stylex.create({
  content: {
    boxSizing: "border-box",
    height: "100%",
    flex: 1,
    minHeight: 0,
    overflow: "clip",
    paddingInlineStart: OUTER_X,
    paddingInlineEnd: OUTER_X,
    paddingBlockStart: CONTENT_START,
    paddingBlockEnd: CONTENT_END,
    "--container-padding-inline-start": OUTER_X,
    "--container-padding-inline-end": OUTER_X,
    "--container-padding-block-start": CONTENT_START,
    "--container-padding-block-end": CONTENT_END,
  },
  scrollable: {
    overflow: "auto",
  },
  fullBleed: {
    paddingInlineStart: 0,
    paddingInlineEnd: 0,
    paddingBlockStart: 0,
    paddingBlockEnd: 0,
    "--container-padding-inline-start": "0px",
    "--container-padding-inline-end": "0px",
    "--container-padding-block-start": "0px",
    "--container-padding-block-end": "0px",
  },
});

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

const isDrawn = (content: unknown) =>
  content !== undefined && content !== null && content !== false;

/** The padding styles of a region's `padding` prop. */
const regionPadding = (padding: SpacingStep | undefined) =>
  padding === undefined
    ? []
    : [
        paddingStyles[padding],
        containerPaddingInlineVarStyles[padding],
        containerPaddingBlockStartVarStyles[padding],
        containerPaddingBlockEndVarStyles[padding],
      ];

export interface LayoutProps<M> {
  readonly header?: View.Content<M> | undefined;
  readonly content?: View.Content<M> | undefined;
  readonly footer?: View.Content<M> | undefined;
  /** `fill`, the default, fills the container's height; `auto` grows. */
  readonly height?: LayoutHeight | undefined;
  /** Padding at the layout's outer edges, on the spacing scale. */
  readonly padding?: SpacingStep | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const LayoutOmittedProps = {
  start: {
    rule: "out-of-scope",
    reason: "The start side panel, with the container queries that align it.",
  },
  end: {
    rule: "out-of-scope",
    reason: "The end side panel, with the container queries that align it.",
  },
  contentWidth: {
    rule: "out-of-scope",
    reason: "The content width the side panels align to.",
  },
  defaultHasDividers: {
    rule: "react-runtime",
    reason:
      "A React context default for the regions' dividers; each region takes `hasDivider`.",
  },
  children: {
    rule: "out-of-scope",
    reason:
      "Free children in place of the regions; `header`, `content` and `footer` draw them.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * A header, a content and a footer stacked, each region drawn with
 * `LayoutHeader`, `LayoutContent` and `LayoutFooter`. Returns the root's
 * builder with the regions drawn.
 */
export const Layout = <M>(
  h: Html.H<M>,
  props: LayoutProps<M>,
): ElementOf<M, "div"> => {
  const height = props.height ?? "fill";
  const isFill = height === "fill";
  const { padding } = props;
  return withStyleX(withThemeProps(elementOf(h, "div"), "layout", { height }), [
    layoutStyles.layoutOuter,
    isFill ? layoutStyles.fill : layoutStyles.auto,
    props.xstyle,
  ]).children(
    withStyleX(elementOf(h, "div"), [
      stylex.defaultMarker(),
      layoutStyles.layoutInner,
      ...stack({ direction: "vertical" }),
      isFill ? layoutStyles.fill : layoutStyles.auto,
      padding === 0 && layoutStyles.fullBleed,
      padding !== undefined && layoutPaddingOuterXVarStyles[padding],
      padding !== undefined && layoutPaddingOuterYVarStyles[padding],
    ]).children(
      props.header,
      withStyleX(elementOf(h, "div"), [
        ...stack({ direction: "horizontal" }),
        layoutStyles.middle,
        !isDrawn(props.header) && layoutStyles.noHeader,
        !isDrawn(props.footer) && layoutStyles.noFooter,
      ]).children(
        withStyleX(elementOf(h, "div"), stackItem({ size: "fill" })).children(
          props.content,
        ),
      ),
      props.footer,
    ),
  );
};

export interface LayoutEdgeProps {
  /** A border on the side that faces the content. */
  readonly hasDivider?: boolean | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly height?: SizeValue | undefined;
  /** Padding on every edge, on the spacing scale. */
  readonly padding?: SpacingStep | undefined;
  /** The landmark's `aria-label`. */
  readonly label?: string | undefined;
  /** The landmark's role. */
  readonly role?: Html.AriaRole | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface LayoutHeaderProps extends LayoutEdgeProps {
  /** Block-end padding, on the spacing scale. */
  readonly paddingBlockEnd?: SpacingStep | undefined;
}

export type LayoutFooterProps = LayoutEdgeProps;

const edge = <M>(
  h: Html.H<M>,
  side: "header" | "footer",
  props: LayoutHeaderProps,
  children: View.Content<M>,
) => {
  const isHeader = side === "header";
  const hasDivider = props.hasDivider === true;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), `layout-${side}`, {}),
    [
      isHeader ? layoutHeaderMarker : layoutFooterMarker,
      edgeStyles.edge,
      hasDivider &&
        (isHeader ? edgeStyles.headerDivider : edgeStyles.footerDivider),
      props.xstyle,
    ],
    { height: size(props.height) },
  )
    .attr("role", props.role)
    .attr("aria-label", props.label)
    .attr("data-divider", hasDivider ? "true" : undefined)
    .children(
      withStyleX(elementOf(h, "div"), [
        isHeader ? edgeStyles.headerInner : edgeStyles.footerInner,
        props.padding === 0 && edgeStyles.fullBleed,
        ...regionPadding(props.padding),
        props.paddingBlockEnd !== undefined &&
          paddingBlockEndStyles[props.paddingBlockEnd],
        props.paddingBlockEnd !== undefined &&
          containerPaddingBlockEndVarStyles[props.paddingBlockEnd],
      ]).children(children),
    );
};

/**
 * A layout's header: the root's builder, with `children` drawn in its padded
 * box. Chain attributes and handlers on it, not children.
 */
export const LayoutHeader = <M>(
  h: Html.H<M>,
  props: LayoutHeaderProps,
  children: View.Content<M>,
): ElementOf<M, "div"> => edge(h, "header", props, children);

/**
 * A layout's footer: the root's builder, with `children` drawn in its padded
 * box. Chain attributes and handlers on it, not children.
 */
export const LayoutFooter = <M>(
  h: Html.H<M>,
  props: LayoutFooterProps,
  children: View.Content<M>,
): ElementOf<M, "div"> =>
  edge(h, "footer", { ...props, paddingBlockEnd: undefined }, children);

export interface LayoutContentProps {
  /** Padding on every edge, on the spacing scale. */
  readonly padding?: SpacingStep | undefined;
  /** Scrolls what overflows; `true` by default. */
  readonly isScrollable?: boolean | undefined;
  /** The landmark's `aria-label`. */
  readonly label?: string | undefined;
  /** The landmark's role. */
  readonly role?: Html.AriaRole | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** A layout's content region. Returns its builder for the caller's children. */
export const LayoutContent = <M>(
  h: Html.H<M>,
  props: LayoutContentProps = {},
): ElementOf<M, "div"> =>
  withStyleX(withThemeProps(elementOf(h, "div"), "layout-content", {}), [
    contentStyles.content,
    props.isScrollable !== false && contentStyles.scrollable,
    props.padding === 0 && contentStyles.fullBleed,
    ...regionPadding(props.padding),
    props.xstyle,
  ])
    .attr("role", props.role)
    .attr("aria-label", props.label);

const edgeOmissions = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the region's content.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

export const LayoutHeaderOmittedProps = edgeOmissions;
export const LayoutFooterOmittedProps = edgeOmissions;

export const LayoutContentOmittedProps = {
  children: sharedOmissions.children,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;
