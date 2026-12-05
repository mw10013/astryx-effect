// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Section`, ported from Astryx 0.7.19 `Section/Section.tsx`. The
 * padding is Astryx's own `container()` and padding styles; the section's
 * styles are copied from Astryx's file, which keeps them private. The sizes
 * are inline styles, as `Stack`'s are, where Astryx sets them through a
 * dynamic StyleX style.
 *
 * Astryx draws two boxes: an outer one that reaches past its container's
 * padding to its edges, with the sizes and `xstyle`, and an inner one with
 * the background, padding and dividers. The port returns the outer box's
 * builder with `children` drawn in the inner one.
 */

import {
  container,
  type SpacingToken,
} from "@astryxdesign/core/Layout/container.stylex";
import {
  containerPaddingBlockEndVarStyles,
  containerPaddingBlockStartVarStyles,
  containerPaddingInlineEndVarStyles,
  containerPaddingInlineStartVarStyles,
  containerPaddingInlineVarStyles,
  paddingBlockEndStyles,
  paddingBlockStartStyles,
  paddingBlockStyles,
  paddingInlineEndStyles,
  paddingInlineStartStyles,
  paddingInlineStyles,
  paddingStyles,
  sectionPaddingPropagationStyles,
  spacingStepToToken,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SectionVariant } from "@astryxdesign/core/Section";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { SectionVariant } from "@astryxdesign/core/Section";

export type SectionDivider = "top" | "bottom" | "start" | "end";

// Copied from Astryx 0.7.19 `Section/Section.tsx`.
const variantStyles = stylex.create({
  section: {
    backgroundColor: colorVars["--color-background-surface"],
  },
  transparent: {
    backgroundColor: "transparent",
  },
  muted: {
    backgroundColor: colorVars["--color-background-muted"],
  },
});

// Copied from Astryx 0.7.19 `Section/Section.tsx`.
const nestedStyles = stylex.create({
  outer: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    marginTop: {
      default: null,
      ":first-child": "calc(-1 * var(--container-padding-block-start, 0px))",
    },
    marginBottom: {
      default: null,
      ":last-child": "calc(-1 * var(--container-padding-block-end, 0px))",
    },
  },
  inner: {
    "--container-padding-inline-start": "0px",
    "--container-padding-inline-end": "0px",
    "--container-padding-block-start": "0px",
    "--container-padding-block-end": "0px",
    height: "100%",
  },
});

// Copied from Astryx 0.7.19 `Section/Section.tsx`.
const minHeightFillStyles = stylex.create({
  outer: {
    display: "flex",
    flexDirection: "column",
  },
  inner: {
    flexGrow: 1,
    minHeight: 0,
  },
});

// Copied from Astryx 0.7.19 `Section/Section.tsx`.
const dividerStyles = stylex.create({
  top: {
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  bottom: {
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
  start: {
    borderInlineStartWidth: 1,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
  },
  end: {
    borderInlineEndWidth: 1,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
});

export interface SectionProps {
  /** The background: `section` by default, `transparent` or `muted`. */
  readonly variant?: SectionVariant | undefined;
  /** A number is pixels; a string is any CSS length. */
  readonly width?: SizeValue | undefined;
  readonly height?: SizeValue | undefined;
  readonly maxWidth?: SizeValue | undefined;
  /** Also makes the inner box grow to fill it. */
  readonly minHeight?: SizeValue | undefined;
  /** The sides that draw a divider border. */
  readonly dividers?: readonly SectionDivider[] | undefined;
  /** Inner padding on all sides, a step of the spacing scale; the theme's by default. */
  readonly padding?: SpacingStep | undefined;
  /** Inline padding; overrides `padding` on the inline axis. */
  readonly paddingInline?: SpacingStep | undefined;
  /** Inline-start padding; overrides `paddingInline` and `padding`. */
  readonly paddingInlineStart?: SpacingStep | undefined;
  /** Inline-end padding; overrides `paddingInline` and `padding`. */
  readonly paddingInlineEnd?: SpacingStep | undefined;
  /** Block padding; overrides `padding` on the block axis. */
  readonly paddingBlock?: SpacingStep | undefined;
  /** Block-start padding; overrides `paddingBlock` and `padding`. */
  readonly paddingBlockStart?: SpacingStep | undefined;
  /** Block-end padding; overrides `paddingBlock` and `padding`. */
  readonly paddingBlockEnd?: SpacingStep | undefined;
  /** StyleX styles merged after the outer box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SectionOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the section's content.",
  },
} satisfies OmittedProps;

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * A full-bleed band of content with its own background and padding. Returns
 * the outer box's builder, with `children` drawn in the padded inner box.
 * Chain attributes and handlers on it, not children.
 */
export const Section = <M, R = never>(
  h: Html.H<M>,
  props: SectionProps,
  children: View.Input<M, R>,
) => {
  const variant = props.variant ?? "section";
  const { padding, paddingInline, paddingBlock, dividers } = props;
  const { paddingInlineStart, paddingInlineEnd } = props;
  const { paddingBlockStart, paddingBlockEnd } = props;
  const fillsMinHeight = props.minHeight !== undefined;
  const token =
    padding === undefined
      ? undefined
      : (spacingStepToToken[padding] as SpacingToken);
  // `padding` 4 is the theme's default, which `container()` already sets.
  const step = padding !== undefined && padding !== 4 ? padding : undefined;
  return withStyleX(
    elementOf(h, "div"),
    [
      nestedStyles.outer,
      fillsMinHeight && minHeightFillStyles.outer,
      props.xstyle,
    ],
    {
      width: size(props.width),
      height: size(props.height),
      maxWidth: size(props.maxWidth),
      minHeight: size(props.minHeight),
    },
  ).children(
    withStyleX(withThemeProps(elementOf(h, "div"), "section", { variant }), [
      nestedStyles.inner,
      fillsMinHeight && minHeightFillStyles.inner,
      ...container(
        token === undefined
          ? { useThemeDefault: "section" }
          : {
              paddingInnerX: token,
              paddingInnerY: token,
              paddingOuterX: token,
              paddingOuterY: token,
            },
      ),
      step !== undefined && paddingStyles[step],
      step !== undefined && containerPaddingInlineVarStyles[step],
      step !== undefined && containerPaddingBlockStartVarStyles[step],
      step !== undefined && containerPaddingBlockEndVarStyles[step],
      padding !== undefined && sectionPaddingPropagationStyles[padding],
      paddingInline !== undefined && paddingInlineStyles[paddingInline],
      paddingInline !== undefined &&
        containerPaddingInlineVarStyles[paddingInline],
      paddingBlock !== undefined && paddingBlockStyles[paddingBlock],
      paddingBlock !== undefined &&
        containerPaddingBlockStartVarStyles[paddingBlock],
      paddingBlock !== undefined &&
        containerPaddingBlockEndVarStyles[paddingBlock],
      paddingBlockStart !== undefined &&
        paddingBlockStartStyles[paddingBlockStart],
      paddingBlockStart !== undefined &&
        containerPaddingBlockStartVarStyles[paddingBlockStart],
      paddingBlockEnd !== undefined && paddingBlockEndStyles[paddingBlockEnd],
      paddingBlockEnd !== undefined &&
        containerPaddingBlockEndVarStyles[paddingBlockEnd],
      paddingInlineStart !== undefined &&
        paddingInlineStartStyles[paddingInlineStart],
      paddingInlineStart !== undefined &&
        containerPaddingInlineStartVarStyles[paddingInlineStart],
      paddingInlineEnd !== undefined &&
        paddingInlineEndStyles[paddingInlineEnd],
      paddingInlineEnd !== undefined &&
        containerPaddingInlineEndVarStyles[paddingInlineEnd],
      variantStyles[variant],
      dividers?.includes("top") === true && dividerStyles.top,
      dividers?.includes("bottom") === true && dividerStyles.bottom,
      dividers?.includes("start") === true && dividerStyles.start,
      dividers?.includes("end") === true && dividerStyles.end,
    ]).children(children),
  );
};
