// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Toolbar`, its look ported from Astryx 0.7.35
 * `Toolbar/Toolbar.tsx` and the `Section/Section.tsx` around it, and drawn
 * on the kit's `Toolbar`. The padding is Astryx's own `container()`.
 *
 * The behavior props, `key` and `props`, are the kit's, as
 * `effect/ui/kit/Toolbar` documents them: the one tab stop, the arrow keys
 * and the disabled items. The look props keep Astryx's names; each content
 * slot is drawn from the kit's parts, so a control takes `toolbar.button`
 * as its element.
 *
 * Left out: the size the toolbar hands its controls, so each control takes
 * its own `size`; the arrow-key hint popover; the tab indicator on a bottom
 * divider; Section's `width`, `height` and padding props.
 */

import { container } from "@astryxdesign/core/Layout/container.stylex";
import { edgeCompSlot } from "@astryxdesign/core/Layout/edgeCompensation.stylex";
import {
  containerPaddingBlockEndVarStyles,
  containerPaddingBlockStartVarStyles,
  paddingBlockStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  sizeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitToolbar from "effect/ui/kit/Toolbar";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type ToolbarSize = "sm" | "md" | "lg";
export type ToolbarGap = SpacingStep;
export type SectionVariant = "section" | "transparent" | "muted";
export type ToolbarDivider = "top" | "bottom" | "start" | "end";

const BLOCK_PADDING = 2 as const;

// Copied from Astryx 0.7.35 `Section/Section.tsx`.
const sectionStyles = stylex.create({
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

// Copied from Astryx 0.7.35 `Section/Section.tsx`.
const variantStyles = stylex.create({
  section: { backgroundColor: colorVars["--color-background-surface"] },
  transparent: { backgroundColor: "transparent" },
  muted: { backgroundColor: colorVars["--color-background-muted"] },
});

// Copied from Astryx 0.7.35 `Section/Section.tsx`.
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

// Copied from Astryx 0.7.35 `Toolbar/Toolbar.tsx`, without the rules for a
// lane that holds an `OverflowList`.
const styles = stylex.create({
  baseFlex: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
  },
  baseThreeLane: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
  },
  verticalThreeLane: {
    alignItems: "stretch",
  },
  vertical: {
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "stretch",
  },
  startSlot: {
    display: "flex",
    alignItems: "center",
  },
  centerSlot: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1000,
    flexShrink: 1,
    flexBasis: "min-content",
    minWidth: 0,
    maxWidth: "max-content",
  },
  sideLane: {
    flexGrow: 1,
    flexShrink: 1,
    flexWrap: "wrap",
    minWidth: stylex.firstThatWorks("fit-content", "-webkit-fit-content"),
  },
  endSlot: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  twoLane: {
    flexWrap: "wrap",
    minWidth: stylex.firstThatWorks("fit-content", "-webkit-fit-content"),
  },
  twoLaneEnd: {
    flexGrow: 1,
  },
  startOnly: {
    flex: "1 1 0%",
  },
  endOnly: {
    marginInlineStart: "auto",
  },
  minHeight: {
    minHeight: sizeVars["--size-element-sm"],
  },
  gap: (gap: string) => ({ gap }),
  sideLaneBasis: (amount: string) => ({
    flexBasis: {
      default: "0px",
      ":has(> [data-astryx-edge-comp]:first-child)": amount,
      ":has(> [data-astryx-edge-comp]:last-child)": amount,
      ":has(> [data-astryx-edge-comp]:first-child):has(> [data-astryx-edge-comp]:last-child)": `calc(2 * ${amount})`,
    },
  }),
});

const SPACING_TOKEN = {
  0: "--spacing-0",
  0.5: "--spacing-0-5",
  1: "--spacing-1",
  1.5: "--spacing-1-5",
  2: "--spacing-2",
  3: "--spacing-3",
  4: "--spacing-4",
  5: "--spacing-5",
  6: "--spacing-6",
  8: "--spacing-8",
  10: "--spacing-10",
} as const satisfies Record<SpacingStep, keyof typeof spacingVars>;

const EDGE_COMP_INSET = `calc(var(--container-padding-inline-start, ${spacingVars["--spacing-4"]}) - ${spacingVars["--spacing-2"]})`;

/** The kit's parts, which a slot draws its controls with. */
export type ToolbarParts = Parameters<
  NonNullable<Parameters<typeof KitToolbar.Toolbar>[1]["view"]>
>[0];

type Slot<M, R> = (toolbar: ToolbarParts) => View.Input<M, R>;

/** The props that draw the toolbar, with Astryx's names and values. */
export interface ToolbarLookProps<M, R = never> {
  /** The toolbar's accessible name. */
  readonly label: string;
  /** Controls at the start. */
  readonly startContent?: Slot<M, R> | undefined;
  /** Controls in the center. */
  readonly centerContent?: Slot<M, R> | undefined;
  /** Controls at the end. */
  readonly endContent?: Slot<M, R> | undefined;
  /** `md` by default. */
  readonly size?: ToolbarSize | undefined;
  /** The gap between controls in a slot, `1` by default. */
  readonly gap?: ToolbarGap | undefined;
  /** `transparent` by default. */
  readonly variant?: SectionVariant | undefined;
  /** Borders around the toolbar. */
  readonly dividers?: readonly ToolbarDivider[] | undefined;
  /** StyleX styles merged after the section's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Toolbar`'s `key` and `props`. */
export type ToolbarProps<M, R = never> = ToolbarLookProps<M, R> &
  Pick<View.Child.Options<KitToolbar.ToolbarProps, never, M>, "key" | "props">;

export const ToolbarOmittedProps = {
  orientation: {
    rule: "kit-owns-it",
    reason: "The kit's `props.orientation`.",
  },
} satisfies OmittedProps;

/**
 * The kit's `Toolbar` with Astryx's look: a section around the toolbar row,
 * whose start, center and end slots the caller draws from the kit's parts.
 */
export const Toolbar = <M, R = never>(
  h: Html.H<M>,
  props: ToolbarProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const size = props.size ?? "md";
  const gap = spacingVars[SPACING_TOKEN[props.gap ?? 1]];
  const variant = props.variant ?? "transparent";
  const isVertical = props.props.orientation === "vertical";
  const dividers = props.dividers ?? [];
  return KitToolbar.Toolbar(h, {
    key: props.key,
    props: props.props,
    view: (toolbar) => {
      const start = props.startContent?.(toolbar);
      const center = props.centerContent?.(toolbar);
      const end = props.endContent?.(toolbar);
      const hasStart = start !== undefined;
      const hasEnd = end !== undefined;
      const slot = (
        content: View.Input<M, R>,
        slotStyles: stylex.StyleXArray<unknown>,
      ) =>
        withStyleX(elementOf(h, "div"), [slotStyles, styles.gap(gap)]).children(
          content,
        );
      const lanes =
        center === undefined
          ? [
              hasStart
                ? slot(start, [
                    styles.startSlot,
                    !hasEnd && styles.startOnly,
                    hasEnd && !isVertical && styles.twoLane,
                    edgeCompSlot.inset(EDGE_COMP_INSET),
                  ])
                : null,
              hasEnd
                ? slot(end, [
                    styles.endSlot,
                    hasStart &&
                      !isVertical && [styles.twoLane, styles.twoLaneEnd],
                    !hasStart && styles.endOnly,
                    edgeCompSlot.inset(EDGE_COMP_INSET),
                  ])
                : null,
            ]
          : [
              slot(start ?? null, [
                styles.startSlot,
                styles.sideLane,
                styles.sideLaneBasis(EDGE_COMP_INSET),
                edgeCompSlot.inset(EDGE_COMP_INSET),
              ]),
              slot(center, styles.centerSlot),
              slot(end ?? null, [
                styles.endSlot,
                styles.sideLane,
                styles.sideLaneBasis(EDGE_COMP_INSET),
                edgeCompSlot.inset(EDGE_COMP_INSET),
              ]),
            ];
      return withStyleX(elementOf(h, "div"), [
        sectionStyles.outer,
        props.xstyle,
      ]).children(
        withStyleX(
          withThemeProps(elementOf(h, "div"), "section", { variant }),
          [
            sectionStyles.inner,
            ...container({ useThemeDefault: "section" }),
            paddingBlockStyles[BLOCK_PADDING],
            containerPaddingBlockStartVarStyles[BLOCK_PADDING],
            containerPaddingBlockEndVarStyles[BLOCK_PADDING],
            variantStyles[variant],
            dividers.includes("top") && dividerStyles.top,
            dividers.includes("bottom") && dividerStyles.bottom,
            dividers.includes("start") && dividerStyles.start,
            dividers.includes("end") && dividerStyles.end,
          ],
        ).children(
          toolbar
            .root(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "toolbar", { size }),
                [
                  center === undefined ? styles.baseFlex : styles.baseThreeLane,
                  isVertical &&
                    (center === undefined
                      ? styles.vertical
                      : styles.verticalThreeLane),
                  styles.minHeight,
                  styles.gap(gap),
                ],
              ),
            )
            .attr("aria-label", props.label)
            .children(lanes),
        ),
      );
    },
  });
};
