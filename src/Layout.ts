// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Layout`, `LayoutHeader`, `LayoutContent`, `LayoutPanel` and
 * `LayoutFooter`, ported from Astryx 0.7.35 `Layout/Layout.tsx` and its
 * siblings to Effect UI view functions. The padding and stack styles are
 * Astryx's exported ones; the regions' styles are copied from those files,
 * which keep them private.
 *
 * Astryx's `LayoutContent` and `LayoutPanel` read from a React context which
 * slots their `Layout` holds. Here `Layout` publishes, as CSS variables on the
 * row that holds the panels and the content, the outer padding to use instead
 * of the inner one on each side that has no header, footer or panel, and the
 * inset that aligns the content to `contentWidth`. A panel knows its slot by
 * its place in that row: the start panel is its first child, the end panel
 * comes after the content.
 *
 * Left out: the scroll region's role and label that `LayoutContent` and
 * `LayoutPanel` add while they overflow; the `data-container` attribute naming the container a
 * region sits in, which the theme does not read; the slide of a resizable
 * panel as it collapses and opens.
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

import { containerBlockBleedStyles } from "./containerBlockBleed.ts";
import {
  cssSize,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layoutFooterMarker, layoutHeaderMarker } from "./layoutEdges.stylex";
import {
  isRegionCollapsed,
  regionSize,
  type ResizableRegion,
} from "./resizableRegion.ts";

export type LayoutHeight = "fill" | "auto";

const SP4 = spacingVars["--spacing-4"];
const OUTER_X = `var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, ${SP4}))`;
const OUTER_Y = `var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, ${SP4}))`;
const INNER_X = `var(--layout-padding-inner-x, ${SP4})`;
const INNER_Y = `var(--layout-padding-inner-y, ${SP4})`;
// A content's and a panel's padding on a side the layout publishes: the outer
// padding where no region sits beyond it, and the inner padding otherwise.
const EDGE_INLINE_START = `var(--_layout-edge-inline-start, ${INNER_X})`;
const EDGE_INLINE_END = `var(--_layout-edge-inline-end, ${INNER_X})`;
const EDGE_BLOCK_START = `var(--_layout-edge-block-start, ${INNER_Y})`;
const EDGE_BLOCK_END = `var(--_layout-edge-block-end, ${INNER_Y})`;
// Content's block padding: none beside a header or footer without a divider,
// the outer padding where there is none, and the inner padding otherwise.
const CONTENT_START = `var(--_layout-flush-block-start, var(--_layout-edge-block-start, ${INNER_Y}))`;
const CONTENT_END = `var(--_layout-flush-block-end, var(--_layout-edge-block-end, ${INNER_Y}))`;

// Copied from Astryx 0.7.35 `Layout/Layout.tsx`, with the edge variables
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
    "--_layout-edge-inline-start": "initial",
    "--_layout-edge-inline-end": "initial",
    "--_layout-align-inline-start": "initial",
    "--_layout-align-inline-end": "initial",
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
  middleQuery: {
    containerType: {
      default: null,
      ":has(> div > .astryx-layout-content)": "inline-size",
    },
  },
  singleColumnContent: {
    width: "100%",
    maxWidth: {
      default: "var(--layout-content-width, none)",
      ":has(> .astryx-layout-content)": "none",
    },
    marginInline: "auto",
  },
  singlePanelMiddle: {
    boxSizing: "border-box",
    width: "100%",
    maxWidth: {
      default: "var(--layout-content-width, none)",
      ":has(> div > .astryx-layout-content)": "none",
    },
    marginInline: {
      default: "auto",
      ":has(> div > .astryx-layout-content)": 0,
    },
  },
  singleStartPanel: {
    paddingInlineStart: {
      default: null,
      ":has(> div > .astryx-layout-content)":
        "max(0px, calc((100% - var(--layout-content-width)) / 2))",
    },
  },
  singleEndPanel: {
    paddingInlineEnd: {
      default: null,
      ":has(> div > .astryx-layout-content)":
        "max(0px, calc((100% - var(--layout-content-width)) / 2))",
    },
  },
  noHeader: { "--_layout-edge-block-start": OUTER_Y },
  noFooter: { "--_layout-edge-block-end": OUTER_Y },
  noStart: { "--_layout-edge-inline-start": OUTER_X },
  noEnd: { "--_layout-edge-inline-end": OUTER_X },
  // The inset a content adds to its padding to align its children to
  // `contentWidth`, as Astryx's \`constrained*\` content styles compute it.
  // Each value is read in the content, where 100cqi is this row's width.
  alignNoPanels: {
    "--_layout-align-inline-start":
      "calc((100cqi - var(--layout-alignment-width)) / 2)",
    "--_layout-align-inline-end":
      "calc((100cqi - var(--layout-alignment-width)) / 2)",
  },
  alignStartPanel: {
    "--_layout-align-inline-end":
      "calc(100cqi - var(--layout-alignment-width))",
  },
  alignEndPanel: {
    "--_layout-align-inline-start":
      "calc(100cqi - var(--layout-alignment-width))",
  },
  fullBleed: {
    "--layout-padding-own-outer-x": "0px",
    "--layout-padding-own-outer-y": "0px",
  },
});

// Copied from Astryx 0.7.35 `Layout/LayoutHeader.tsx` and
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

// Copied from Astryx 0.7.35 `Layout/LayoutContent.tsx`.
const contentStyles = stylex.create({
  content: {
    boxSizing: "border-box",
    height: "100%",
    flex: 1,
    minHeight: 0,
    overflow: "clip",
    paddingInlineStart: EDGE_INLINE_START,
    paddingInlineEnd: EDGE_INLINE_END,
    paddingBlockStart: CONTENT_START,
    paddingBlockEnd: CONTENT_END,
    "--container-padding-inline-start": EDGE_INLINE_START,
    "--container-padding-inline-end": EDGE_INLINE_END,
    "--container-padding-block-start": CONTENT_START,
    "--container-padding-block-end": CONTENT_END,
  },
  scrollable: {
    overflow: "auto",
  },
  // Astryx's `constrained*` styles, with the inset its layout publishes.
  constrained: {
    paddingInlineStart:
      "max(var(--container-padding-inline-start, 0px), calc(var(--_layout-align-inline-start, 0px) + var(--container-padding-inline-start, 0px)))",
    paddingInlineEnd:
      "max(var(--container-padding-inline-end, 0px), calc(var(--_layout-align-inline-end, 0px) + var(--container-padding-inline-end, 0px)))",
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

const dynamicStyles = stylex.create({
  contentWidthVar: (width: string) => ({ "--layout-content-width": width }),
  contentAlignmentWidthVar: (width: string) => ({
    "--layout-alignment-width": width,
  }),
  contentWidth: (width: string) => ({
    width: "100%",
    maxWidth: width,
    marginInline: "auto",
  }),
});

/**
 * Astryx's test for a `contentWidth` the content can align to inside a full
 * width scroll region: one that takes part in CSS arithmetic. Others keep the
 * constrained middle row.
 */
const alignsInside = (width: SizeValue) => {
  if (typeof width === "number") return true;
  const value = width.trim().toLowerCase();
  if (value.includes("%")) return false;
  return (
    value === "0" ||
    /^-?(?:\d+(?:\.\d+)?|\.\d+)[a-z]+$/u.test(value) ||
    /^(?:calc|min|max|clamp)\(/u.test(value)
  );
};

// Copied from Astryx 0.7.35 `Layout/LayoutPanel.tsx`, the slot read from the
// panel's place in the layout's row: first in the start slot, after the
// content in the end slot. A panel alone in a wrapper, as `AppShell`'s sticky
// side nav, is a start panel.
const panelStyles = stylex.create({
  panel: {
    boxSizing: "border-box",
    flexShrink: 0,
    overflow: "clip",
    paddingInlineStart: { default: INNER_X, ":first-child": OUTER_X },
    paddingInlineEnd: { default: INNER_X, ":not(:first-child)": OUTER_X },
    paddingBlockStart: EDGE_BLOCK_START,
    paddingBlockEnd: EDGE_BLOCK_END,
    "--container-padding-inline-start": {
      default: INNER_X,
      ":first-child": OUTER_X,
    },
    "--container-padding-inline-end": {
      default: INNER_X,
      ":not(:first-child)": OUTER_X,
    },
    "--container-padding-block-start": EDGE_BLOCK_START,
    "--container-padding-block-end": EDGE_BLOCK_END,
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
  scrollable: {
    overflow: "auto",
  },
  zeroWidth: {
    paddingInlineStart: 0,
    paddingInlineEnd: 0,
    overflow: "clip",
  },
  divider: {
    borderInlineEndWidth: { default: null, ":first-child": 1 },
    borderInlineEndStyle: { default: null, ":first-child": "solid" },
    borderInlineEndColor: {
      default: null,
      ":first-child": colorVars["--color-border"],
    },
    borderInlineStartWidth: { default: null, ":not(:first-child)": 1 },
    borderInlineStartStyle: { default: null, ":not(:first-child)": "solid" },
    borderInlineStartColor: {
      default: null,
      ":not(:first-child)": colorVars["--color-border"],
    },
  },
  // Without a divider, the panel and the content share one gap.
  collapse: {
    marginInlineEnd: { default: null, ":first-child": `calc(-1 * ${INNER_X})` },
    marginInlineStart: {
      default: null,
      ":not(:first-child)": `calc(-1 * ${INNER_X})`,
    },
  },
});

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

export interface LayoutProps<M, R = never> {
  readonly header?: View.Input<M, R>;
  readonly content?: View.Input<M, R>;
  readonly footer?: View.Input<M, R>;
  /** The start side panel, drawn with `LayoutPanel`. */
  readonly start?: View.Input<M, R>;
  /** The end side panel, drawn with `LayoutPanel`. */
  readonly end?: View.Input<M, R>;
  /**
   * The width the regions' content aligns to, centered when narrower than the
   * layout. Numbers are pixels; strings are used as written.
   */
  readonly contentWidth?: SizeValue | undefined;
  /** `fill`, the default, fills the container's height; `auto` grows. */
  readonly height?: LayoutHeight | undefined;
  /** Padding at the layout's outer edges, on the spacing scale. */
  readonly padding?: SpacingStep | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const LayoutOmittedProps = {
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
 * A header, a row of the start panel, the content and the end panel, and a
 * footer, each region drawn with `LayoutHeader`, `LayoutPanel`,
 * `LayoutContent` and `LayoutFooter`. Returns the root's builder with the
 * regions drawn.
 */
export const Layout = <M, R = never>(
  h: Html.H<M>,
  props: LayoutProps<M, R>,
) => {
  const height = props.height ?? "fill";
  const isFill = height === "fill";
  const { padding } = props;
  const hasStart = isRenderable(props.start);
  const hasEnd = isRenderable(props.end);
  const hasBothPanels = hasStart && hasEnd;
  const hasOnePanel = hasStart !== hasEnd;
  const contentWidth = cssSize(props.contentWidth);
  const alignInside =
    props.contentWidth !== undefined && alignsInside(props.contentWidth);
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
      contentWidth !== undefined && dynamicStyles.contentWidthVar(contentWidth),
      alignInside &&
        contentWidth !== undefined &&
        dynamicStyles.contentAlignmentWidthVar(contentWidth),
    ]).children(
      props.header,
      withStyleX(elementOf(h, "div").key("middle"), [
        ...stack({ direction: "horizontal" }),
        layoutStyles.middle,
        contentWidth !== undefined &&
          (!alignInside || hasBothPanels) &&
          dynamicStyles.contentWidth(contentWidth),
        alignInside && !hasBothPanels && layoutStyles.middleQuery,
        alignInside && hasOnePanel && layoutStyles.singlePanelMiddle,
        alignInside && hasStart && !hasEnd && layoutStyles.singleStartPanel,
        alignInside && !hasStart && hasEnd && layoutStyles.singleEndPanel,
        !isRenderable(props.header) && layoutStyles.noHeader,
        !isRenderable(props.footer) && layoutStyles.noFooter,
        !hasStart && layoutStyles.noStart,
        !hasEnd && layoutStyles.noEnd,
        !hasStart && !hasEnd && layoutStyles.alignNoPanels,
        hasStart && !hasEnd && layoutStyles.alignStartPanel,
        !hasStart && hasEnd && layoutStyles.alignEndPanel,
      ]).children(
        hasStart ? props.start : null,
        withStyleX(elementOf(h, "div").key("content"), [
          ...stackItem({ size: "fill" }),
          alignInside &&
            !hasStart &&
            !hasEnd &&
            layoutStyles.singleColumnContent,
        ]).children(props.content),
        hasEnd ? props.end : null,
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

const edge = <M, R>(
  h: Html.H<M>,
  side: "header" | "footer",
  props: LayoutHeaderProps,
  children: View.Input<M, R>,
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
    { height: cssSize(props.height) },
  )
    .attr("role", props.role)
    .attr("aria-label", props.label)
    .attr("data-divider", hasDivider ? "true" : undefined)
    .children(
      withStyleX(elementOf(h, "div"), [
        isHeader ? edgeStyles.headerInner : edgeStyles.footerInner,
        containerBlockBleedStyles.publish,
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
export const LayoutHeader = <M, R = never>(
  h: Html.H<M>,
  props: LayoutHeaderProps,
  children: View.Input<M, R>,
) => edge(h, "header", props, children);

/**
 * A layout's footer: the root's builder, with `children` drawn in its padded
 * box. Chain attributes and handlers on it, not children.
 */
export const LayoutFooter = <M, R = never>(
  h: Html.H<M>,
  props: LayoutFooterProps,
  children: View.Input<M, R>,
) => edge(h, "footer", { ...props, paddingBlockEnd: undefined }, children);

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
    containerBlockBleedStyles.publish,
    props.isScrollable !== false && contentStyles.scrollable,
    props.padding === 0 && contentStyles.fullBleed,
    ...regionPadding(props.padding),
    props.padding !== 0 && contentStyles.constrained,
    props.xstyle,
  ])
    .attr("role", props.role)
    .attr("aria-label", props.label);

export interface LayoutPanelProps {
  /** A border on the side that faces the content. */
  readonly hasDivider?: boolean | undefined;
  /**
   * Padding on every edge, on the spacing scale, in place of the automatic
   * inset and the gap shared with the content. `0` is full bleed.
   */
  readonly padding?: SpacingStep | undefined;
  /** Scrolls what overflows; `true` by default. */
  readonly isScrollable?: boolean | undefined;
  /** The landmark's `aria-label`. */
  readonly label?: string | undefined;
  /** The landmark's role, such as `navigation` or `complementary`. */
  readonly role?: Html.AriaRole | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /**
   * The region whose size is the panel's width, in place of `width`. Draw a
   * `ResizeHandle` with the same region right after a start panel, or right
   * before an end one with `isReversed`; a second handle in the same view
   * needs a `key`. A collapsed panel has no width and is inert.
   */
  readonly resizable?: ResizableRegion | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * A side panel for a layout's `start` or `end` slot. Returns its builder for
 * the caller's children.
 */
export const LayoutPanel = <M>(
  h: Html.H<M>,
  props: LayoutPanelProps = {},
): ElementOf<M, "div"> => {
  const { padding, resizable } = props;
  const width = resizable === undefined ? props.width : regionSize(resizable);
  const isZeroWidth = width === 0;
  const isCollapsed = resizable !== undefined && isRegionCollapsed(resizable);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "layout-panel", {}),
    [
      panelStyles.panel,
      containerBlockBleedStyles.publish,
      props.isScrollable !== false && !isZeroWidth && panelStyles.scrollable,
      padding === 0 && panelStyles.fullBleed,
      ...regionPadding(padding),
      props.hasDivider === true && panelStyles.divider,
      props.hasDivider !== true &&
        padding === undefined &&
        !isZeroWidth &&
        panelStyles.collapse,
      isZeroWidth && panelStyles.zeroWidth,
      props.xstyle,
    ],
    { width: cssSize(width) },
  )
    .attr("role", props.role)
    .attr("aria-label", props.label)
    .attr("inert", isCollapsed ? "" : undefined)
    .attr("aria-hidden", isCollapsed ? "true" : undefined);
};

export const LayoutPanelOmittedProps = {
  children: sharedOmissions.children,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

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
