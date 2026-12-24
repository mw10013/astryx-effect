// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tooltip`: the kit's `Tooltip` with the look of Astryx 0.7.35
 * `Tooltip/useTooltip.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Tooltip` documents it. The
 * port holds only whether the tooltip shows. Pass `describesTrigger` for text
 * that adds to the trigger's name.
 *
 * Left out: the touch tap that opens it; the hover indication under a text
 * trigger; `focusTrigger`; `anchorRef`'s sibling mode.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitTooltip from "effect/ui/kit/Tooltip";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { wholePixelPositioner } from "./wholePixelPositioner.ts";

export { TooltipProvider } from "effect/ui/kit/Tooltip";

// Copied from Astryx 0.7.35 `Tooltip/useTooltip.tsx`: `container` is the
// layer's surface, `content` its inner box. `wrapperContents` is from
// `Tooltip/Tooltip.tsx`, the box around the trigger that draws nothing.
const styles = stylex.create({
  wrapperContents: {
    display: "contents",
  },
  container: {
    backgroundColor: colorVars["--color-background-inverted"],
    color: colorVars["--color-background-surface"],
    borderRadius: radiusVars["--radius-container"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  content: {
    paddingBlockStart: spacingVars["--spacing-1"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    paddingInlineStart: spacingVars["--spacing-2"],
    paddingInlineEnd: spacingVars["--spacing-2"],
    maxWidth: 300,
    wordBreak: "break-word",
  },
  contentMaxWidth: (maxWidth: string) => ({ maxWidth }),
});

// Resets the browser's popover box.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

/** Astryx's `--spacing-1`, in pixels, as the kit's `sideOffset`. */
export const TOOLTIP_GAP = 4;

const ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const satisfies Record<KitTooltip.TooltipSide, unknown>;

const { open: _open, ...propsFields } = KitTooltip.TooltipProps.fields;

/** The kit's `TooltipProps` without `open`, which the tooltip holds. */
export const TooltipProps = Schema.Struct(propsFields);
export type TooltipProps = typeof TooltipProps.Type;

const TooltipMessage = UiSchema.TaggedEnum({
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
});

const HeldTooltip = Html.component({
  name: "AstryxTooltip",
  props: TooltipProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: TooltipMessage,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenTooltip: ($) => $.evolve({ open: true }),
    RequestedCloseTooltip: ($) => $.evolve({ open: false }),
  },
  parts: (p, model) =>
    p.child(KitTooltip.Tooltip, {
      props: { ...p.props, open: model.open },
      onEmit: {
        RequestedOpen: () => TooltipMessage.RequestedOpenTooltip(),
        RequestedClose: () => TooltipMessage.RequestedCloseTooltip(),
      },
      parts: (tooltip) => tooltip,
    }),
});

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitTooltip.Tooltip>[1]["view"]>
>[0];

/**
 * The kit's `trigger` part, which a `Button` or `IconButton` takes as
 * `tooltip`, or the caller applies to its own `<button>` or `<a href>`.
 */
export type TooltipTrigger = KitParts["trigger"];

/** What `view` gets: the kit's `trigger` part, and whether it shows. */
export interface TooltipParts {
  readonly trigger: TooltipTrigger;
  readonly open: boolean;
}

/** The props that draw the tooltip, with Astryx's names. */
export interface TooltipLookProps {
  /** The text, short and on one subject. */
  readonly content: string;
  /** The width at which the text wraps, padding included; 300 pixels by default. */
  readonly maxWidth?: number | string | undefined;
}

export interface TooltipOptions<M, R = never> extends TooltipLookProps {
  /** Names the instance under its parent; two tooltips there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `open` aside. */
  readonly props?: TooltipProps | undefined;
  /** Draws the trigger with `tooltip.trigger`. */
  readonly view: (tooltip: TooltipParts) => View.Input<M, R>;
}

/**
 * A tooltip with Astryx's look on the kit's behavior. Its wrapper draws
 * nothing, so the trigger lays out as the caller's child.
 */
export const Tooltip = <M, R = never>(
  h: Html.H<M>,
  options: TooltipOptions<M, R>,
) =>
  HeldTooltip(h, {
    key: options.key,
    props: {
      sideOffset: TOOLTIP_GAP,
      collisionPadding: LAYER_GUTTER,
      ...options.props,
    },
    view: (tooltip) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        options.view(tooltip),
        tooltipLayer(h, tooltip, options.content, options.maxWidth),
      ),
  });

/**
 * The kit tooltip's positioner and popup with Astryx's surface, `content`
 * its text, for a port that holds the kit's `Tooltip` itself.
 */
export const tooltipLayer = <M>(
  h: Html.H<M>,
  tooltip: KitParts,
  content: string,
  maxWidth?: TooltipLookProps["maxWidth"],
) =>
  tooltip
    .positioner(
      withStyleX(elementOf(h, "div"), [
        layerTextReset.reset,
        overlayPaddingReset.reset,
        positionerStyles.base,
        wholePixelPositioner(tooltip.side, tooltip.align),
      ]),
    )
    .children(
      tooltip
        .popup(
          withStyleX(withThemeProps(elementOf(h, "div"), "tooltip", {}), [
            styles.container,
            styles.content,
            maxWidth !== undefined &&
              styles.contentMaxWidth(
                typeof maxWidth === "number"
                  ? `${String(maxWidth)}px`
                  : maxWidth,
              ),
            ENTRANCE[tooltip.side],
          ]),
        )
        .children(content),
    );

export const TooltipOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "`view` draws the trigger with the kit's `trigger` part.",
  },
  anchorRef: {
    rule: "react-runtime",
    reason: "A React ref; the kit's `anchor` prop takes an element's id.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  delay: { rule: "kit-owns-it", reason: "The kit's `props.delay`." },
  hideDelay: { rule: "kit-owns-it", reason: "The kit's `props.closeDelay`." },
  focusTrigger: {
    rule: "kit-owns-it",
    reason: "The kit opens on keyboard focus of the trigger alone.",
  },
  touchTrigger: {
    rule: "out-of-scope",
    reason: "The kit's tooltip does not open on touch.",
  },
  isEnabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The tooltip holds `open` and grants the kit's requests.",
  },
  hasHoverIndication: {
    rule: "out-of-scope",
    reason: "The kit's trigger is a button or a link, never bare text.",
  },
  isOpen: {
    rule: "kit-owns-it",
    reason: "The tooltip holds `open` and grants the kit's requests.",
  },
  isDefaultOpen: {
    rule: "out-of-scope",
    reason: "No tooltip in the app shows before it is hovered or focused.",
  },
} satisfies OmittedProps;
