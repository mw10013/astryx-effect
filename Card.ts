// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Card`, ported from Astryx 0.7.17 `Card/Card.tsx` to an Effect UI
 * view function. The padding is Astryx's own `container()`; the card's styles
 * and `Layout/containerCorners.stylex.ts`, which Astryx keeps private, are
 * copied.
 *
 * Left out: `LayoutContainerScope`, a React context that tells `Layout`
 * children they sit in a card. No port reads it yet.
 */

import type { CardVariant } from "@astryxdesign/core/Card";
import {
  container,
  type SpacingToken,
} from "@astryxdesign/core/Layout/container.stylex";
import { spacingStepToToken } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  borderVars,
  colorVars,
  radiusVars,
  shadowVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { CardVariant } from "@astryxdesign/core/Card";

// Copied from Astryx 0.7.17 `Card/Card.tsx`.
const styles = stylex.create({
  card: {
    "--_card-radius": radiusVars["--radius-container"],
    "--_card-radius-top-left": "initial",
    "--_card-radius-top-right": "initial",
    "--_card-radius-bottom-right": "initial",
    "--_card-radius-bottom-left": "initial",
    "--_card-radius-start-start": "initial",
    "--_card-radius-start-end": "initial",
    "--_card-radius-end-start": "initial",
    "--_card-radius-end-end": "initial",
    borderRadius: "var(--_card-radius)",
    minWidth: 0,
    overflow: "clip",
    boxShadow:
      "var(--_card-ring, 0 0 transparent), var(--_card-elevation, 0 0 transparent)",
  },
  withBorder: {
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    paddingInlineStart: `calc(var(--container-padding-inline-start) - ${borderVars["--border-width"]})`,
    paddingInlineEnd: `calc(var(--container-padding-inline-end) - ${borderVars["--border-width"]})`,
    paddingBlockStart: `calc(var(--container-padding-block-start) - ${borderVars["--border-width"]})`,
    paddingBlockEnd: `calc(var(--container-padding-block-end) - ${borderVars["--border-width"]})`,
  },
  corners: {
    "--_container-host-radius": "var(--_card-radius)",
    "--_container-host-radius-top-left": "var(--_card-radius-top-left)",
    "--_container-host-radius-top-right": "var(--_card-radius-top-right)",
    "--_container-host-radius-bottom-right": "var(--_card-radius-bottom-right)",
    "--_container-host-radius-bottom-left": "var(--_card-radius-bottom-left)",
    "--_container-host-radius-start-start": "var(--_card-radius-start-start)",
    "--_container-host-radius-start-end": "var(--_card-radius-start-end)",
    "--_container-host-radius-end-start": "var(--_card-radius-end-start)",
    "--_container-host-radius-end-end": "var(--_card-radius-end-end)",
  },
  scrollable: {
    overflow: "auto",
  },
});

// Copied from Astryx 0.7.17 `Card/Card.tsx`. Partial, so a variant a theme
// adds draws the base styles for the theme's rule to paint over.
const variantStyles: Partial<Record<CardVariant, stylex.StyleXStyles>> =
  stylex.create({
    default: { backgroundColor: colorVars["--color-background-card"] },
    transparent: { backgroundColor: "transparent" },
    muted: { backgroundColor: colorVars["--color-background-muted"] },
    blue: { backgroundColor: colorVars["--color-background-blue"] },
    cyan: { backgroundColor: colorVars["--color-background-cyan"] },
    gray: { backgroundColor: colorVars["--color-background-gray"] },
    green: { backgroundColor: colorVars["--color-background-green"] },
    orange: { backgroundColor: colorVars["--color-background-orange"] },
    pink: { backgroundColor: colorVars["--color-background-pink"] },
    purple: { backgroundColor: colorVars["--color-background-purple"] },
    red: { backgroundColor: colorVars["--color-background-red"] },
    teal: { backgroundColor: colorVars["--color-background-teal"] },
    yellow: { backgroundColor: colorVars["--color-background-yellow"] },
  });

// Copied from Astryx 0.7.17 `Card/Card.tsx`.
const elevationStyles = stylex.create({
  none: { "--_card-elevation": "0 0 transparent" },
  low: { "--_card-elevation": shadowVars["--shadow-low"] },
  med: { "--_card-elevation": shadowVars["--shadow-med"] },
  high: { "--_card-elevation": shadowVars["--shadow-high"] },
});

// Copied from Astryx 0.7.17 `Layout/containerCorners.stylex.ts`.
const containerCornerStyles = stylex.create({
  fromHostRadius: {
    "--_container-corner-start-start": {
      default:
        "var(--_container-host-radius-start-start, var(--_container-host-radius-top-left, var(--_container-host-radius)))",
      ":dir(rtl)":
        "var(--_container-host-radius-start-start, var(--_container-host-radius-top-right, var(--_container-host-radius)))",
    },
    "--_container-corner-start-end": {
      default:
        "var(--_container-host-radius-start-end, var(--_container-host-radius-top-right, var(--_container-host-radius)))",
      ":dir(rtl)":
        "var(--_container-host-radius-start-end, var(--_container-host-radius-top-left, var(--_container-host-radius)))",
    },
    "--_container-corner-end-start": {
      default:
        "var(--_container-host-radius-end-start, var(--_container-host-radius-bottom-left, var(--_container-host-radius)))",
      ":dir(rtl)":
        "var(--_container-host-radius-end-start, var(--_container-host-radius-bottom-right, var(--_container-host-radius)))",
    },
    "--_container-corner-end-end": {
      default:
        "var(--_container-host-radius-end-end, var(--_container-host-radius-bottom-right, var(--_container-host-radius)))",
      ":dir(rtl)":
        "var(--_container-host-radius-end-end, var(--_container-host-radius-bottom-left, var(--_container-host-radius)))",
    },
  },
  publish: {
    "--container-corner-start-start": {
      default: "0px",
      ":has(> [data-container-corner]:first-child)": {
        default: "var(--_container-corner-start-start, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
    "--container-corner-start-end": {
      default: "0px",
      ":has(> [data-container-corner]:first-child)": {
        default: "var(--_container-corner-start-end, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
    "--container-corner-end-start": {
      default: "0px",
      ":has(> [data-container-corner]:last-child)": {
        default: "var(--_container-corner-end-start, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
    "--container-corner-end-end": {
      default: "0px",
      ":has(> [data-container-corner]:last-child)": {
        default: "var(--_container-corner-end-end, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
  },
});

export type CardElevation = keyof typeof elevationStyles;

export interface CardProps {
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. A fixed height scrolls. */
  readonly height?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly maxWidth?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly minHeight?: SizeValue | undefined;
  /** A step of the spacing scale; omitted, the theme's card padding. */
  readonly padding?: SpacingStep | undefined;
  /** `default`, the only one with a border, by default. */
  readonly variant?: CardVariant | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: CardElevation | undefined;
  /** StyleX styles merged after the card's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CardOmittedProps = {
  children: sharedOmissions.children,
} satisfies OmittedProps;

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * A container for a self-contained item, with Astryx's background, border,
 * radius and padding. Returns the `div`'s builder, so the caller chains
 * `.children(...)`.
 */
export const Card = <M>(
  h: Html.H<M>,
  props: CardProps = {},
): ElementOf<M, "div"> => {
  const variant = props.variant ?? "default";
  const elevation = props.elevation ?? "none";
  const hasFixedHeight = props.height !== undefined && props.height !== "auto";
  const token =
    props.padding === undefined
      ? undefined
      : (spacingStepToToken[props.padding] as SpacingToken);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "card", { variant, elevation }),
    [
      styles.card,
      variantStyles[variant],
      elevationStyles[elevation],
      hasFixedHeight && styles.scrollable,
      ...container(
        token === undefined
          ? { useThemeDefault: "card" }
          : {
              paddingInnerX: token,
              paddingInnerY: token,
              paddingOuterX: token,
              paddingOuterY: token,
            },
      ),
      styles.corners,
      containerCornerStyles.fromHostRadius,
      containerCornerStyles.publish,
      // After the container padding, so the border-inset calc wins.
      variant === "default" && styles.withBorder,
      props.xstyle,
    ],
    {
      width: size(props.width),
      height: size(props.height),
      maxWidth: size(props.maxWidth),
      minHeight: size(props.minHeight),
    },
  );
};
