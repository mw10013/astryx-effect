// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `HoverCard`, its look ported from Astryx 0.7.23
 * `HoverCard/HoverCard.tsx` and `HoverCard/useHoverCard.tsx`, and drawn on
 * the kit's `PreviewCard`; there is no kit hover card. The trigger's and the
 * surface's styles are copied from those files, which keep them private; the
 * entrance is Astryx's exported `layerAnimations`.
 *
 * The behavior is the kit's, as `effect/ui/kit/PreviewCard` documents it:
 * the hover and keyboard-focus timing, the pointer's path from the trigger to
 * the card, Escape and a press outside, and the placement. Its props and
 * events are the kit's `PreviewCardProps` and `PreviewCardEvents`, and `view`
 * draws the trigger with `hoverCard.trigger`, the kit's `trigger` part with
 * Astryx's text-trigger look. The caller holds `open`, as the kit asks.
 * Astryx places a hover card above its trigger, so `side` is `top` unless
 * `props` says otherwise.
 *
 * The kit's trigger is always an `<a>`, a link the card previews, so it
 * takes the look of Astryx's text trigger: inline, in the text's color, with
 * Astryx's focus ring and, unless `hasHoverIndication` is `false`, the dashed
 * underline.
 *
 * Left out: a trigger other than a link (Astryx wraps any element, and
 * makes a text trigger a focusable `<span>`); the popup's role, `dialog`
 * with a `label` or `group` without, and the trigger's `aria-controls` or
 * `aria-describedby`, since the kit keeps the link the only way in for
 * assistive technology and gives the popup no role; opening on a tap, where
 * the kit opens nothing on touch; opening on any focus, where the kit opens
 * only on focus that shows a ring, after the same delay as a hover;
 * `isEnabled`; Astryx's 300 and 200 millisecond delays, where the kit's are
 * 600 and 300 unless the trigger's `delay` and `closeDelay` say otherwise.
 * Focus moves into the card only by Tab from the trigger, which the card
 * follows in the page, and never by itself; put nothing in the card that the
 * link's own page doesn't also offer.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { layerViewportInset } from "@astryxdesign/core/Layer/layerViewportInset.stylex";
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

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Astryx's gap, `--spacing-1`, is padding on the side
// facing the trigger, as the kit's `sideOffset` is, so the pointer crosses
// it without leaving the card.
const positionerStyles = stylex.create({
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
 * the card is closed.
 */
export const hoverCardSurface = <M>(
  h: Html.H<M>,
  previewCard: PreviewCardParts<M>,
  content: View.Content<M> | string,
  xstyle?: stylex.StyleXStyles,
) =>
  previewCard
    .portal(elementOf(h, "div"))
    ?.children(
      previewCard
        .positioner(
          withStyleX(elementOf(h, "div"), [
            layerTextReset.reset,
            overlayPaddingReset.reset,
            positionerStyles.base,
            positionerStyles[previewCard.side],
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
    props: { side: "top", collisionPadding: LAYER_GUTTER, ...options.props },
    onEmit: options.onEmit,
    view: (previewCard) =>
      withStyleX(elementOf(h, "span"), styles.wrapperContents).children(
        options.view({
          open: previewCard.open,
          trigger: (trigger = {}) =>
            previewCard.trigger({
              element: withStyleX(trigger.element ?? elementOf(h, "a"), [
                focusOutlineStyles.focusVisible,
                styles.wrapperInline,
                styles.link,
                options.hasHoverIndication !== false && styles.hoverIndication,
              ]),
              delay: trigger.delay,
              closeDelay: trigger.closeDelay,
            }),
        }),
        hoverCardSurface(h, previewCard, options.content, options.xstyle),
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
