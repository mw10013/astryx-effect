// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A row's swipe actions as `Item` and `ListItem` draw them: `SwipeActions`
 * with Astryx's look, whose styles are copied, since Astryx keeps them private.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  SwipeActions,
  type SwipeActionsAction,
  type SwipeActionsProps,
  type SwipeSide,
} from "./SwipeActions.ts";

const TRAVEL = "var(--_item-swipe-travel, 0px)";
const CONFIRM = "var(--_item-swipe-confirm, 0)";
const SIGN = "var(--_item-swipe-sign, 1)";
const ENTRIES_X = `calc(var(--_item-swipe-pin, 0px) - ${SIGN} * min(${SIGN} * ${TRAVEL}, var(--_item-swipe-open, 0px)))`;
// 1 as soon as a full swipe starts to confirm.
const COVERED = `min(1, 1000 * ${CONFIRM})`;

// Copied from Astryx 0.7.35 `Swipe/swipeHost.stylex.ts` and
// `Swipe/SwipeActionsLayer.tsx`. Astryx draws the covered actions from React
// state; here they follow the confirm value.
const styles = stylex.create({
  root: {
    touchAction: "pan-y pinch-zoom",
    transform: `translate3d(${TRAVEL}, 0, 0)`,
  },
  cover: {
    position: "absolute",
    inset: 0,
    zIndex: 1,
  },
  panel: {
    position: "absolute",
    insetBlock: 0,
    insetInline: 0,
    zIndex: 1,
    overflow: "clip",
    borderRadius: "inherit",
    pointerEvents: "none",
    transform: `translate3d(calc(-1 * ${TRAVEL}), 0, 0)`,
  },
  track: {
    position: "absolute",
    insetBlock: 0,
    width: "200%",
    overflow: "clip",
    borderRadius: "inherit",
    display: "flex",
    isolation: "isolate",
    backgroundColor: colorVars["--color-background-surface"],
    transform: `translate3d(${TRAVEL}, 0, 0)`,
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      zIndex: -1,
      opacity: COVERED,
      pointerEvents: "none",
    },
  },
  trackLeading: {
    insetInlineEnd: "100%",
    flexDirection: "row-reverse",
  },
  trackTrailing: {
    insetInlineStart: "100%",
  },
  action: {
    transform: `translate3d(${ENTRIES_X}, 0, 0)`,
    flexShrink: 0,
    pointerEvents: "auto",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 72,
    height: "100%",
    paddingInline: spacingVars["--spacing-3"],
    boxSizing: "border-box",
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    appearance: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    whiteSpace: "nowrap",
    // Not Astryx's: the panel clips a ring outside the button, and inside it
    // the ring's own color is that of an accent fill.
    outlineOffset: { default: null, ":focus-visible": "-4px" },
    outlineColor: { default: null, ":focus-visible": "currentColor" },
  },
  innerAction: {
    opacity: `calc(1 - ${COVERED})`,
  },
  disabledAction: {
    filter: "opacity(0.5)",
  },
  outerAction: {
    position: "relative",
    transform: `translate3d(calc(${ENTRIES_X} + var(--_item-swipe-slide, 0px) * ${CONFIRM}), 0, 0)`,
  },
  outerActionLeading: {
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineEnd: "100%",
      width: "100vw",
      backgroundColor: "inherit",
      pointerEvents: "none",
    },
  },
  outerActionTrailing: {
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: "100%",
      width: "100vw",
      backgroundColor: "inherit",
      pointerEvents: "none",
    },
  },
});

const FORCED_COLORS = "@media (forced-colors: active)";

// Copied from Astryx 0.7.35 `Swipe/SwipeActionsLayer.tsx`.
const variantStyles = stylex.create({
  neutral: {
    backgroundColor: colorVars["--color-neutral"],
    color: colorVars["--color-text-primary"],
  },
  accent: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
  },
  destructive: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
    borderWidth: { default: 0, [FORCED_COLORS]: "1px" },
    borderStyle: { default: "none", [FORCED_COLORS]: "solid" },
    borderColor: { default: null, [FORCED_COLORS]: "CanvasText" },
  },
});

// Copied from Astryx 0.7.35 `Swipe/SwipeActionsLayer.tsx`.
const trackFillStyles = stylex.create({
  neutral: { "::before": { backgroundColor: colorVars["--color-neutral"] } },
  accent: { "::before": { backgroundColor: colorVars["--color-accent"] } },
  destructive: { "::before": { backgroundColor: colorVars["--color-error"] } },
});

export type SwipeActionVariant = "neutral" | "accent" | "destructive";

/** One action beside a row. */
export interface SwipeAction<M, R = never> extends SwipeActionsAction {
  readonly label: string;
  /** Drawn above the label. */
  readonly icon?: View.Input<M, R> | undefined;
  /** `accent` by default. */
  readonly variant?: SwipeActionVariant | undefined;
  /** Sent when it is pressed, or performed by a full swipe. */
  readonly onActivate: M;
}

/** What a finger finds beside a row, with Astryx's `createSwipe` names. */
export interface SwipeOptions<M, R = never> extends Pick<
  SwipeActionsProps,
  "behavior"
> {
  /** Names the row under its parent, such as its record's id. */
  readonly key: string;
  /** On the side the row's text starts from, the outermost last. */
  readonly leading?: readonly SwipeAction<M, R>[] | undefined;
  /** On the other side, the outermost last. */
  readonly trailing?: readonly SwipeAction<M, R>[] | undefined;
}

const SIDES: readonly SwipeSide[] = ["leading", "trailing"];

const dataOf = <M, R>(
  actions: readonly SwipeAction<M, R>[] | undefined,
): readonly SwipeActionsAction[] | undefined =>
  actions?.map(({ id, isDisabled, hasRemoval }) => ({
    id,
    isDisabled,
    hasRemoval,
  }));

/** `row` with `swipe`'s actions beside it. A disabled row has none. */
export const swipedRow = <M, T extends "div" | "li" | "span", R = never>(
  h: Html.H<M>,
  swipe: SwipeOptions<M, R>,
  { isDisabled }: { readonly isDisabled: boolean },
  row: ElementOf<M, T, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const sides = isDisabled ? [] : SIDES;
  const actionsOf = (side: SwipeSide) =>
    sides.includes(side) ? (swipe[side] ?? []) : [];
  return SwipeActions(h, {
    key: swipe.key,
    props: {
      behavior: swipe.behavior,
      leading: dataOf(actionsOf("leading")),
      trailing: dataOf(actionsOf("trailing")),
    },
    onEmit: ({ id }) =>
      sides.flatMap(actionsOf).find((action) => action.id === id)?.onActivate,
    view: (parts) => {
      const panel = (side: SwipeSide) => {
        const actions = actionsOf(side);
        const outermost = actions.at(-1);
        if (outermost === undefined) return undefined;
        const isLeading = side === "leading";
        return withStyleX(
          parts.panel(elementOf(h, "div").key(side), side),
          styles.panel,
        ).children(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "item-swipe-panel", { side }),
            [
              styles.track,
              isLeading ? styles.trackLeading : styles.trackTrailing,
              trackFillStyles[outermost.variant ?? "accent"],
            ],
          ).children(
            actions.map((action) => {
              const variant = action.variant ?? "accent";
              return withStyleX(
                withThemeProps(
                  parts.action(
                    elementOf(h, "button").key(action.id),
                    action.id,
                  ),
                  "item-swipe-action",
                  { variant },
                ),
                [
                  focusOutlineStyles.focusVisible,
                  styles.action,
                  variantStyles[variant],
                  action.isDisabled === true && styles.disabledAction,
                  action === outermost
                    ? [
                        styles.outerAction,
                        isLeading
                          ? styles.outerActionLeading
                          : styles.outerActionTrailing,
                      ]
                    : styles.innerAction,
                ],
              ).children(
                action.icon,
                elementOf(h, "span").children(action.label),
              );
            }),
          ),
        );
      };
      return withStyleX(parts.root(row), styles.root).children(
        parts.open !== undefined &&
          withStyleX(
            parts.cover(elementOf(h, "div").key("cover")),
            styles.cover,
          ),
        SIDES.map(panel),
      );
    },
  });
};
