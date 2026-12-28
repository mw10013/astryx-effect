// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a `Button` needs from its `ButtonGroup`, and the styles that join it
 * to its neighbours. Copied from Astryx 0.7.35 `Button/Button.tsx` and
 * `privateAttributes/tooltipDescription.stylex.ts`, which Astryx keeps
 * private.
 *
 * Astryx's buttons read their group from React context and find the group's
 * ends with `:first-child` and a last-child selector. Here `ButtonGroup`
 * hands each button a `ButtonGroupMember`, which knows its place from the
 * group's `items`, so a button inside a `DropdownMenu`'s or a `Tooltip`'s
 * box joins its neighbours too.
 */

import {
  borderVars,
  colorVars,
  radiusVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { ElementOf } from "./internal.ts";

/** One button's place in its group, which `Button` takes as `buttonGroup`. */
export interface ButtonGroupMember {
  readonly orientation: "horizontal" | "vertical";
  /** The group's size, which the button takes unless it sets its own. */
  readonly size: "sm" | "md" | "lg";
  readonly isFirst: boolean;
  readonly isLast: boolean;
  /** The group or its item is disabled; a popup's own `props.disabled` needs it. */
  readonly isDisabled: boolean;
  /** The kit `Toolbar`'s `button` part for this member's item. */
  readonly link: <M>(element: ElementOf<M, "a">) => ElementOf<M, "a">;
  readonly part: <M>(element: ElementOf<M, "button">) => ElementOf<M, "button">;
}

const FORCED_COLORS = "@media (forced-colors: active)";

// Copied from Astryx 0.7.35 `Button/Button.tsx` and
// `privateAttributes/tooltipDescription.stylex.ts`.
const horizontal = stylex.create({
  member: {
    borderStartStartRadius: 0,
    borderEndStartRadius: 0,
    borderStartEndRadius: 0,
    borderEndEndRadius: 0,
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
  },
  first: {
    borderStartStartRadius: radiusVars["--radius-element"],
    borderEndStartRadius: radiusVars["--radius-element"],
    borderInlineStartWidth: 0,
    borderInlineStartStyle: "none",
  },
  last: {
    borderStartEndRadius: radiusVars["--radius-element"],
    borderEndEndRadius: radiusVars["--radius-element"],
  },
  onSolid: {
    borderInlineStartColor: colorVars["--color-on-accent"],
  },
  edge: {
    borderBlockStartWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderBlockStartStyle: { default: null, [FORCED_COLORS]: "solid" },
    borderBlockEndWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderBlockEndStyle: { default: null, [FORCED_COLORS]: "solid" },
  },
  edgeFirst: {
    borderInlineStartWidth: { default: 0, [FORCED_COLORS]: "1px" },
    borderInlineStartStyle: { default: "none", [FORCED_COLORS]: "solid" },
  },
  edgeLast: {
    borderInlineEndWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderInlineEndStyle: { default: null, [FORCED_COLORS]: "solid" },
  },
  edgeColor: {
    borderBlockStartColor: { default: null, [FORCED_COLORS]: "ButtonText" },
    borderBlockEndColor: { default: null, [FORCED_COLORS]: "ButtonText" },
    borderInlineEndColor: { default: null, [FORCED_COLORS]: "ButtonText" },
  },
  edgeColorOnError: {
    borderBlockStartColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    borderBlockEndColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    borderInlineEndColor: { default: null, [FORCED_COLORS]: "CanvasText" },
  },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx` and
// `privateAttributes/tooltipDescription.stylex.ts`.
const vertical = stylex.create({
  member: {
    borderStartStartRadius: 0,
    borderEndStartRadius: 0,
    borderStartEndRadius: 0,
    borderEndEndRadius: 0,
    borderBlockStartWidth: borderVars["--border-width"],
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border"],
  },
  first: {
    borderStartStartRadius: radiusVars["--radius-element"],
    borderStartEndRadius: radiusVars["--radius-element"],
    borderBlockStartWidth: 0,
    borderBlockStartStyle: "none",
  },
  last: {
    borderEndStartRadius: radiusVars["--radius-element"],
    borderEndEndRadius: radiusVars["--radius-element"],
  },
  onSolid: {
    borderBlockStartColor: colorVars["--color-on-accent"],
  },
  edge: {
    borderInlineStartWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderInlineStartStyle: { default: null, [FORCED_COLORS]: "solid" },
    borderInlineEndWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderInlineEndStyle: { default: null, [FORCED_COLORS]: "solid" },
  },
  edgeFirst: {
    borderBlockStartWidth: { default: 0, [FORCED_COLORS]: "1px" },
    borderBlockStartStyle: { default: "none", [FORCED_COLORS]: "solid" },
  },
  edgeLast: {
    borderBlockEndWidth: { default: null, [FORCED_COLORS]: "1px" },
    borderBlockEndStyle: { default: null, [FORCED_COLORS]: "solid" },
  },
  edgeColor: {
    borderInlineStartColor: { default: null, [FORCED_COLORS]: "ButtonText" },
    borderInlineEndColor: { default: null, [FORCED_COLORS]: "ButtonText" },
    borderBlockEndColor: { default: null, [FORCED_COLORS]: "ButtonText" },
  },
  edgeColorOnError: {
    borderInlineStartColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    borderInlineEndColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    borderBlockEndColor: { default: null, [FORCED_COLORS]: "CanvasText" },
  },
});

/**
 * The corners, divider and forced-colors edge of one button in its group. A
 * `ghost` button has no fill, so forced colors give it no edge.
 */
export const buttonGroupMemberStyles = (
  { orientation, isFirst, isLast }: ButtonGroupMember,
  variant: "primary" | "secondary" | "ghost" | "destructive",
): stylex.StyleXArray<unknown> => {
  const styles = orientation === "vertical" ? vertical : horizontal;
  return [
    styles.member,
    isFirst && styles.first,
    isLast && styles.last,
    (variant === "primary" || variant === "destructive") && styles.onSolid,
    variant !== "ghost" && [
      styles.edge,
      isFirst && styles.edgeFirst,
      isLast && styles.edgeLast,
      variant === "destructive" ? styles.edgeColorOnError : styles.edgeColor,
    ],
  ];
};
