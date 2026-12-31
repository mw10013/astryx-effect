// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Toolbar`, its look ported from Astryx 0.7.35
 * `Toolbar/Toolbar.tsx`, in a `Section`, and drawn on the kit's `Toolbar`.
 *
 * The behavior props, `key` and `props`, are the kit's, as
 * `effect/ui/kit/Toolbar` documents them: the one tab stop, the arrow keys
 * and the disabled items. The look props keep Astryx's names; each content
 * slot is drawn from the kit's parts, so a control takes `toolbar.button`
 * as its element.
 *
 * Left out: the tab indicator on a bottom divider.
 */

import { edgeCompSlot } from "@astryxdesign/core/Layout/edgeCompensation.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import { sizeVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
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
import { keyboardHint } from "./keyboardHint.ts";
import { Section, type SectionProps, type SectionVariant } from "./Section.ts";

export type { SectionVariant } from "./Section.ts";

export type ToolbarSize = "sm" | "md" | "lg";
export type ToolbarGap = SpacingStep;
export type ToolbarDivider = "top" | "bottom" | "start" | "end";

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
  root: {
    "--_segment-vertical-key-display": "none",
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
>[0] & { readonly size: ToolbarSize };

type Slot<M, R> = (toolbar: ToolbarParts) => View.Input<M, R>;

/** The props that draw the toolbar, with Astryx's names and values. */
export interface ToolbarLookProps<M, R = never> extends Pick<
  SectionProps,
  | "padding"
  | "width"
  | "height"
  | "paddingBlock"
  | "paddingInline"
  | "paddingBlockStart"
  | "paddingBlockEnd"
  | "paddingInlineStart"
  | "paddingInlineEnd"
> {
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
  return KitToolbar.Toolbar(h, {
    key: props.key,
    props: props.props,
    view: (parts) => {
      const toolbar = { ...parts, size };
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
      return Section(
        h,
        {
          variant,
          dividers: props.dividers,
          width: props.width,
          height: props.height,
          padding: props.padding,
          paddingInline: props.paddingInline,
          paddingInlineStart: props.paddingInlineStart,
          paddingInlineEnd: props.paddingInlineEnd,
          paddingBlockStart: props.paddingBlockStart,
          paddingBlockEnd: props.paddingBlockEnd,
          paddingBlock:
            props.paddingBlock ?? (props.padding === undefined ? 2 : undefined),
          xstyle: props.xstyle,
        },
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
                styles.root,
                styles.gap(gap),
              ],
            ),
          )
          .attr("aria-label", props.label)
          .children(
            lanes,
            keyboardHint(h, props.props.orientation ?? "horizontal"),
          ),
      );
    },
  });
};
