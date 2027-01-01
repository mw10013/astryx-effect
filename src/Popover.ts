// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Popover`: the kit's `Popover` with the look of Astryx 0.7.35
 * `Popover/Popover.tsx` and `Popover/usePopover.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Popover` documents it. Pass
 * `content` as a function to name the popover with the kit's `title` part and
 * to draw its `description`, `close` and `initialFocus`.
 *
 * A sheet uses the kit's Drawer parts. Left out: the `none` role.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  overlayPaddingReset,
  paddingStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitPopover from "effect/ui/kit/Popover";
import type * as View from "effect/ui/View";

import { BottomSheet, sheetButtonTrigger } from "./BottomSheet.ts";
import {
  cssSize,
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { popupPresentation, type Presentation } from "./popupPresentation.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { scopeOf } from "./scope.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

// Copied from Astryx 0.7.35: `anchorWrapper` from `Popover/Popover.tsx`, the
// box around the trigger; `surface` and `contentWrapper` from
// `Popover/usePopover.tsx`; `surfaceViewportFit` and `matchTrigger` from
// `Popover/Popover.tsx`, where `matchTrigger` reads CSS anchor sizing and
// here the kit's `--anchor-width`. The kit's positioner sits in an empty
// portal box, so `max-content` stands in for the viewport's room that
// Astryx's layer shrinks to fit.
export const popoverStyles = stylex.create({
  grow: {
    "@media (pointer: coarse)": {
      animationName: "none",
      transformOrigin: "var(--transform-origin)",
      transitionProperty: "opacity, scale",
      transitionDuration: {
        default: `${durationVars["--duration-medium-min"]}, calc(${durationVars["--duration-medium-min"]} * ${reducedMotionTransform.factor})`,
        ":is([data-ending-style])": `${durationVars["--duration-exit"]}, calc(${durationVars["--duration-exit"]} * ${reducedMotionTransform.factor})`,
        "@media (prefers-reduced-motion: reduce)": "150ms, 0s",
      },
      transitionTimingFunction: {
        default: easeVars["--ease-entrance"],
        ":is([data-ending-style])": easeVars["--ease-exit"],
      },
      opacity: {
        default: 1,
        ":is([data-starting-style], [data-ending-style])": 0,
      },
      "@media (prefers-reduced-motion: no-preference)": {
        scale: {
          default: "1",
          ":is([data-starting-style], [data-ending-style])": `calc(1 - 0.99 * ${reducedMotionTransform.factor})`,
        },
      },
    },
  },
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

// The kit's positioner is the browser's popover, which has a border, a fill and
// padding. Its margins stay: the kit reads them as its gaps to the viewport's
// edges.
export const popoverPositionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

export const POPOVER_ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const satisfies Record<KitPopover.PopoverSide, unknown>;

// Copied from Astryx 0.7.35 `Layer/clampInlineSize.ts`: keywords cannot sit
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
  const length = cssSize(width);
  return `min(${length}, ${layerViewportInset.maxInlineSizeFallback})`;
};

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitPopover.Popover>[1]["view"]>
>[0];

/** The kit's `trigger` part, which a `Button` takes as `element`. */
export type PopoverTrigger = KitParts["trigger"];

/** What `view` gets: the kit's `trigger` part, and whether it shows. */
export type PopoverParts = Pick<KitParts, "trigger" | "open">;

/** The kit's parts that `content` draws with. */
export type PopoverContentParts = Pick<
  KitParts,
  "title" | "description" | "close" | "initialFocus"
>;

/** The props that draw the popover, with Astryx's names and values. */
export interface PopoverLookProps<M, R = never> {
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  /** What the popover shows, or a function that draws it from the kit's parts. */
  readonly content:
    | View.Content<M, R>
    | string
    | ((popover: PopoverContentParts) => View.Input<M, R>);
  /** Names a popover without a `title`, which wins over it. */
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

export interface PopoverOptions<M, R = never>
  extends PopoverLookProps<M, R>, PopoverBehaviorProps<M> {
  /** Draws the trigger with `popover.trigger`. */
  readonly view: (popover: PopoverParts) => View.Input<M, R>;
}

/**
 * A popover with Astryx's look on the kit's behavior. `view` draws the
 * trigger in Astryx's `inline-flex` box, and the popup follows it in the top
 * layer while it shows.
 */
const anchoredPopover = <M, R = never>(
  h: Html.H<M>,
  options: PopoverOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  KitPopover.Popover(h, {
    key: options.key,
    props: {
      align: "start",
      sideOffset: 4,
      ...options.props,
      collisionPadding: layerGutter(scopeOf(h), options.props.collisionPadding),
    },
    onEmit: options.onEmit,
    view: (popover) =>
      withStyleX(elementOf(h, "div"), popoverStyles.anchorWrapper).children(
        options.view(popover),
        popover.portal(elementOf(h, "div"))?.children(
          popover
            .positioner(
              withStyleX(elementOf(h, "div"), [
                layerTextReset.reset,
                overlayPaddingReset.reset,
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
                  popoverStyles.grow,
                  options.width === undefined ||
                  options.width === "" ||
                  options.width === 0
                    ? popoverStyles.matchTrigger
                    : popoverStyles.customWidth(widthOf(options.width)),
                  options.xstyle,
                ],
              )
                .attr("aria-label", options.label)
                .children(
                  typeof options.content === "function"
                    ? options.content(popover)
                    : options.content,
                ),
            ),
        ),
      ),
  });

export const Popover = <M, R = never>(
  h: Html.H<M>,
  options: PopoverOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  if (
    options.presentation === undefined ||
    options.presentation === "popover"
  ) {
    return anchoredPopover(h, options);
  }
  const emit = options.onEmit;
  return popupPresentation(
    h,
    options.key,
    { presentation: options.presentation, open: options.props.open },
    (surface) =>
      surface === "popover"
        ? anchoredPopover(h, options)
        : BottomSheet(
            h,
            {
              key: options.key,
              label: options.label ?? "Popover",
              height: "tall",
              padding: options.padding ?? 3,
              xstyle: options.xstyle,
              props: options.props,
              onEmit: {
                RequestedOpen: ({ triggerId }) => {
                  const event = KitPopover.PopoverEvents.RequestedOpen({
                    triggerId,
                    reason: "trigger-press",
                  });
                  return typeof emit === "function"
                    ? emit(event)
                    : emit?.RequestedOpen(event);
                },
                RequestedClose: ({ reason }) => {
                  const event = KitPopover.PopoverEvents.RequestedClose({
                    reason: reason === "swipe" ? "close-press" : reason,
                  });
                  return typeof emit === "function"
                    ? emit(event)
                    : emit?.RequestedClose(event);
                },
                Settled: (event) =>
                  typeof emit === "function"
                    ? emit(event)
                    : emit?.Settled(event),
                Snapped: () => undefined,
              },
            },
            (sheet) =>
              typeof options.content === "function"
                ? options.content(sheet)
                : options.content,
            (sheet) =>
              options.view({
                open: options.props.open,
                trigger: sheetButtonTrigger(sheet.trigger),
              }),
          ),
  );
};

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
    rule: "kit-owns-it",
    reason: "The kit's `close` part, which `content` draws.",
  },
  closeButtonLabel: {
    rule: "kit-owns-it",
    reason: "The label of the button `content` draws with the `close` part.",
  },
  hasAutoFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `props.initialFocus`, and its `initialFocus` part.",
  },
  hasLightDismiss: {
    rule: "kit-owns-it",
    reason: "The kit always asks to close on a press outside.",
  },
  hasEscapeDismiss: {
    rule: "kit-owns-it",
    reason: "The kit always asks to close on Escape.",
  },
} satisfies OmittedProps;
