// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Popover`, its look ported from Astryx 0.7.19 `Popover/Popover.tsx`
 * and `Popover/usePopover.tsx`, and drawn on the kit's `Popover`. The
 * surface's styles are copied from those files, which keep them private; the
 * entrance is Astryx's exported `layerAnimations`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Popover` documents it: the
 * press that opens it, focus into the popup and back to the trigger, Escape
 * and a press outside, and the placement. Its props and events are the
 * kit's `PopoverProps` and `PopoverEvents`, and `view` draws the trigger with
 * the kit's `trigger` part. The caller holds `open`, as the kit asks. Astryx
 * places a popover below its trigger at the start, so `align` is `start`
 * unless `props` says otherwise, and keeps it Astryx's gutter from the
 * viewport's edges, `collisionPadding` `LAYER_GUTTER`.
 *
 * Left out: Astryx's hidden close button, which shows when Tab reaches it,
 * where the kit closes on Tab out of the popup; the bottom sheet under a
 * finger and its grow-from-trigger motion; the `none` role.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { layerViewportInset } from "@astryxdesign/core/Layer/layerViewportInset.stylex";
import {
  overlayPaddingReset,
  paddingStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitPopover from "effect/ui/kit/Popover";
import type * as View from "effect/ui/View";

import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

// Copied from Astryx 0.7.19: `anchorWrapper` from `Popover/Popover.tsx`, the
// box around the trigger; `surface` and `contentWrapper` from
// `Popover/usePopover.tsx`; `surfaceViewportFit` and `matchTrigger` from
// `Popover/Popover.tsx`, where `matchTrigger` reads CSS anchor sizing and
// here the kit's `--anchor-width`. The kit's positioner sits in an empty
// portal box, so `max-content` stands in for the viewport's room that
// Astryx's layer shrinks to fit.
export const popoverStyles = stylex.create({
  anchorWrapper: {
    display: "inline-flex",
  },
  surface: {
    backgroundColor: colorVars["--color-background-popover"],
    color: colorVars["--color-text-primary"],
    "--_popover-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_popover-radius)",
    boxShadow: shadowVars["--shadow-low"],
  },
  contentWrapper: {
    position: "relative",
  },
  surfaceViewportFit: {
    boxSizing: "border-box",
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxBlockSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxBlockSize})`,
      `calc(${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  matchTrigger: {
    width: "max-content",
    minWidth: stylex.firstThatWorks(
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSize})`,
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSizeFallback})`,
    ),
  },
  customWidth: (width: string) => ({ width }),
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Astryx's gap, `--spacing-1`, is padding on the side
// facing the trigger, as the kit's `sideOffset` would be.
export const popoverPositionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
  top: { paddingBlockEnd: spacingVars["--spacing-1"] },
  bottom: { paddingBlockStart: spacingVars["--spacing-1"] },
  left: { paddingInlineEnd: spacingVars["--spacing-1"] },
  right: { paddingInlineStart: spacingVars["--spacing-1"] },
  "inline-start": { paddingInlineEnd: spacingVars["--spacing-1"] },
  "inline-end": { paddingInlineStart: spacingVars["--spacing-1"] },
});

export const POPOVER_ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const satisfies Record<KitPopover.PopoverSide, unknown>;

// Copied from Astryx 0.7.19 `Layer/clampInlineSize.ts`: keywords cannot sit
// inside `min()`, so they stay as written.
const INTRINSIC_WIDTHS = new Set([
  "auto",
  "contain",
  "fit-content",
  "inherit",
  "initial",
  "max-content",
  "min-content",
  "revert",
  "revert-layer",
  "stretch",
  "unset",
]);

const widthOf = (width: number | string): string => {
  if (typeof width === "string") {
    const trimmed = width.trim();
    const keyword = trimmed.toLowerCase();
    if (INTRINSIC_WIDTHS.has(keyword) || keyword.startsWith("fit-content(")) {
      return trimmed;
    }
  }
  const length = typeof width === "number" ? `${String(width)}px` : width;
  return `min(${length}, ${layerViewportInset.maxInlineSizeFallback})`;
};

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitPopover.Popover>[1]["view"]>
>[0];

/** The kit's `trigger` part, which a `Button` takes as `element`. */
export type PopoverTrigger = KitParts["trigger"];

/** What `view` gets: the kit's `trigger` part, and whether it shows. */
export interface PopoverParts {
  readonly trigger: PopoverTrigger;
  readonly open: boolean;
}

/** The props that draw the popover, with Astryx's names and values. */
export interface PopoverLookProps<M> {
  /** What the popover shows. */
  readonly content: View.Content<M> | string;
  /** The popup's `aria-label`. */
  readonly label?: string | undefined;
  /**
   * Numbers are pixels; strings are CSS widths. Without one, the popover is
   * at least as wide as its trigger.
   */
  readonly width?: number | string | undefined;
  /** The surface's padding on the spacing scale, `3` by default. */
  readonly padding?: SpacingStep | undefined;
  /** StyleX styles merged after the surface's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitPopoverOptions<M> = Parameters<typeof KitPopover.Popover<M>>[1];

/** The kit's `props`, `onEmit` and `key`. */
export type PopoverBehaviorProps<M> = Pick<
  KitPopoverOptions<M>,
  "key" | "props" | "onEmit"
>;

export interface PopoverOptions<M>
  extends PopoverLookProps<M>, PopoverBehaviorProps<M> {
  /** Draws the trigger with `popover.trigger`. */
  readonly view: (popover: PopoverParts) => View.Input<M>;
}

/**
 * A popover with Astryx's look on the kit's behavior. `view` draws the
 * trigger in Astryx's `inline-flex` box, and the popup follows it in the top
 * layer while it shows.
 */
export const Popover = <M>(h: Html.H<M>, options: PopoverOptions<M>) =>
  KitPopover.Popover(h, {
    key: options.key,
    props: { align: "start", collisionPadding: LAYER_GUTTER, ...options.props },
    onEmit: options.onEmit,
    view: (popover) =>
      withStyleX(elementOf(h, "div"), popoverStyles.anchorWrapper).children(
        options.view({ trigger: popover.trigger, open: popover.open }),
        popover.portal(elementOf(h, "div"))?.children(
          popover
            .positioner(
              withStyleX(elementOf(h, "div"), [
                layerTextReset.reset,
                overlayPaddingReset.reset,
                popoverPositionerStyles.base,
                popoverPositionerStyles[popover.side],
              ]),
            )
            .children(
              withStyleX(
                withThemeProps(
                  popover.popup(elementOf(h, "div")),
                  "popover",
                  {},
                ),
                [
                  surfaceEdgeStyles.edgeWithFocusRing,
                  popoverStyles.contentWrapper,
                  popoverStyles.surface,
                  paddingStyles[options.padding ?? 3],
                  popoverStyles.surfaceViewportFit,
                  POPOVER_ENTRANCE[popover.side],
                  options.width === undefined ||
                  options.width === "" ||
                  options.width === 0
                    ? popoverStyles.matchTrigger
                    : popoverStyles.customWidth(widthOf(options.width)),
                  options.xstyle,
                ],
              )
                .attr("aria-label", options.label)
                .children(options.content),
            ),
        ),
      ),
  });

export const PopoverOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "`view` draws the trigger with the kit's `trigger` part.",
  },
  anchorRef: {
    rule: "react-runtime",
    reason: "A React ref; the kit's `props.anchor` takes an element's id.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  isEnabled: {
    rule: "kit-owns-it",
    reason: "The `disabled` option of the kit's `trigger` part.",
  },
  role: {
    rule: "out-of-scope",
    reason: "The kit's popup is always a dialog.",
  },
  isModal: { rule: "kit-owns-it", reason: "The kit's `props.modal`." },
  hasCloseButton: {
    rule: "out-of-scope",
    reason:
      "Astryx's hidden close button; the kit closes on Escape, a press outside, and Tab out of the popup.",
  },
  closeButtonLabel: {
    rule: "out-of-scope",
    reason: "Belongs to `hasCloseButton`.",
  },
  hasAutoFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `props.initialFocus`.",
  },
  hasLightDismiss: {
    rule: "kit-owns-it",
    reason: "The kit always asks to close on a press outside.",
  },
  hasEscapeDismiss: {
    rule: "kit-owns-it",
    reason: "The kit always asks to close on Escape.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet under a finger; the popover is always anchored.",
  },
} satisfies OmittedProps;
