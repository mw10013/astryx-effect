// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `HoverCard`: the kit's `PreviewCard` with the look of Astryx
 * 0.7.23 `HoverCard/HoverCard.tsx` and `HoverCard/useHoverCard.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/PreviewCard` documents it. Its
 * trigger is always a link and its popup has no role, so put nothing in the
 * card that the link's own page doesn't also offer.
 *
 * Left out: a trigger other than a link; the popup's role and name; opening
 * on a tap, and on focus that shows no ring; Astryx's 300 and 200 millisecond
 * delays.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as PreviewCard from "effect/ui/kit/PreviewCard";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { wholePixelPositioner } from "./wholePixelPositioner.ts";

// Copied from Astryx 0.7.23: `wrapperContents`, `wrapperInline` and
// `hoverIndication` from `HoverCard/HoverCard.tsx`; `container` and `content`
// from `HoverCard/useHoverCard.tsx`; `viewportFit` from `Layer/useLayer.tsx`,
// the cap every anchored layer takes. `link` is the port's own: it draws the
// kit's `<a>` as Astryx's `<span>`. The kit's positioner sits in an empty
// portal box, so `max-content` stands in for the room Astryx's layer
// shrinks to fit.
const styles = stylex.create({
  wrapperContents: {
    display: "contents",
  },
  wrapperInline: {
    display: "inline",
  },
  link: {
    color: "inherit",
    textDecorationLine: "none",
  },
  hoverIndication: {
    textDecorationLine: "underline",
    textDecorationStyle: "dashed",
    textDecorationColor: colorVars["--color-border-emphasized"],
    textUnderlineOffset: spacingVars["--spacing-0-5"],
  },
  container: {
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    "--_hovercard-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_hovercard-radius)",
    boxShadow: shadowVars["--shadow-med"],
  },
  viewportFit: {
    boxSizing: "border-box",
    width: "max-content",
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxBlockSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxBlockSize})`,
      `calc(${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  content: {
    display: "block",
    paddingBlockStart: spacingVars["--spacing-3"],
    paddingBlockEnd: spacingVars["--spacing-3"],
    paddingInlineStart: spacingVars["--spacing-3"],
    paddingInlineEnd: spacingVars["--spacing-3"],
  },
});

const gapStyles = stylex.create({
  top: { paddingBlockEnd: spacingVars["--spacing-1"] },
  bottom: { paddingBlockStart: spacingVars["--spacing-1"] },
  left: { paddingInlineEnd: spacingVars["--spacing-1"] },
  right: { paddingInlineStart: spacingVars["--spacing-1"] },
  "inline-start": { paddingInlineEnd: spacingVars["--spacing-1"] },
  "inline-end": { paddingInlineStart: spacingVars["--spacing-1"] },
});

const ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const satisfies Record<PreviewCard.PreviewCardSide, unknown>;

/** The options of `hoverCard.trigger`, the kit's `trigger` part's. */
export interface HoverCardTriggerOptions<M> {
  /** The caller's `h.a`, `h.a` when left out. Chain its `href` and label. */
  readonly element?: ElementOf<M, "a"> | undefined;
  /** Milliseconds the pointer rests, or keyboard focus stays, before the card opens, 600 by default. */
  readonly delay?: number | undefined;
  /** Milliseconds after the pointer leaves the link and the card before it closes, 300 by default. */
  readonly closeDelay?: number | undefined;
}

/** What `view` gets: the trigger part, and whether the card shows. */
export interface HoverCardParts<M> {
  /** The kit's `trigger` part, an `<a>` with Astryx's text-trigger look. */
  readonly trigger: (options?: HoverCardTriggerOptions<M>) => ElementOf<M, "a">;
  readonly open: boolean;
}

/** The props that draw the hover card, with Astryx's names and values. */
export interface HoverCardLookProps<M> {
  /** What the card shows. */
  readonly content: View.Content<M> | string;
  /**
   * The dashed underline under the trigger, which is always text here:
   * `auto` and `true` draw it, `false` leaves it out.
   */
  readonly hasHoverIndication?: "auto" | boolean | undefined;
  /** StyleX styles merged after the card surface's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitPreviewCardOptions<M> = Parameters<
  typeof PreviewCard.PreviewCard<M>
>[1];

/** The kit's `props`, `onEmit` and `key`. */
export type HoverCardBehaviorProps<M> = Pick<
  KitPreviewCardOptions<M>,
  "key" | "props" | "onEmit"
>;

export interface HoverCardOptions<M>
  extends HoverCardLookProps<M>, HoverCardBehaviorProps<M> {
  /** Draws the trigger with `hoverCard.trigger`. */
  readonly view: (hoverCard: HoverCardParts<M>) => View.Input<M>;
}

/** The kit's `PreviewCard` parts, as its `view` gets them. */
export type PreviewCardParts<M> = Parameters<
  NonNullable<KitPreviewCardOptions<M>["view"]>
>[0];

/**
 * The card's portal, positioner and surface around `content`, with Astryx's
 * look, for a `PreviewCard` whose trigger the caller draws. Undefined while
 * the card is closed. Pass `hasSideOffset` when the card's props set the gap.
 */
export const hoverCardSurface = <M>(
  h: Html.H<M>,
  previewCard: PreviewCardParts<M>,
  content: View.Content<M> | string,
  xstyle?: stylex.StyleXStyles,
  hasSideOffset = false,
) =>
  previewCard
    .portal(elementOf(h, "div"))
    ?.children(
      previewCard
        .positioner(
          withStyleX(elementOf(h, "div"), [
            layerTextReset.reset,
            overlayPaddingReset.reset,
            !hasSideOffset && gapStyles[previewCard.side],
            wholePixelPositioner(previewCard.side, previewCard.align),
          ]),
        )
        .children(
          withStyleX(
            withThemeProps(
              previewCard.popup(elementOf(h, "div")),
              "hover-card",
              {},
            ),
            [
              styles.container,
              styles.viewportFit,
              ENTRANCE[previewCard.side],
              xstyle,
            ],
          ).children(
            withStyleX(elementOf(h, "div"), styles.content).children(content),
          ),
        ),
    );

/**
 * A hover card with Astryx's look on the kit's behavior. `view` draws the
 * trigger, and the card follows it in the page, in the top layer while it
 * shows, both in Astryx's `display: contents` wrapper, so the trigger lays
 * out as the wrapper's parent's child and Tab from it reaches the card.
 */
export const HoverCard = <M>(h: Html.H<M>, options: HoverCardOptions<M>) =>
  PreviewCard.PreviewCard(h, {
    key: options.key,
    props: {
      side: "top",
      sideOffset: 4,
      collisionPadding: LAYER_GUTTER,
      ...options.props,
    },
    onEmit: options.onEmit,
    view: (previewCard) =>
      withStyleX(elementOf(h, "span"), styles.wrapperContents).children(
        options.view({
          open: previewCard.open,
          trigger: (trigger = {}) =>
            previewCard.trigger({
              ...trigger,
              element: withStyleX(trigger.element ?? elementOf(h, "a"), [
                focusOutlineStyles.focusVisible,
                styles.wrapperInline,
                styles.link,
                options.hasHoverIndication !== false && styles.hoverIndication,
              ]),
            }),
        }),
        hoverCardSurface(h, previewCard, options.content, options.xstyle, true),
      ),
  });

export const HoverCardOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "`view` draws the trigger with the kit's `trigger` part.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  delay: {
    rule: "kit-owns-it",
    reason: "The `delay` option of the kit's `trigger` part.",
  },
  hideDelay: {
    rule: "kit-owns-it",
    reason: "The `closeDelay` option of the kit's `trigger` part.",
  },
  focusTrigger: {
    rule: "kit-owns-it",
    reason: "The kit opens on keyboard focus of the link alone.",
  },
  touchTrigger: {
    rule: "out-of-scope",
    reason: "The kit's card opens nothing on touch.",
  },
  isEnabled: {
    rule: "kit-owns-it",
    reason: "The caller holds `open` and may refuse `RequestedOpen`.",
  },
  label: {
    rule: "out-of-scope",
    reason:
      "The kit's popup has no role, so a name would label nothing; the link is the only way in.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  isDefaultOpen: {
    rule: "kit-owns-it",
    reason: "The caller's Model starts with `open` true.",
  },
  className: {
    rule: "out-of-scope",
    reason: "The card's surface takes `xstyle`.",
  },
  style: {
    rule: "out-of-scope",
    reason: "The card's surface takes `xstyle`.",
  },
} satisfies OmittedProps;
