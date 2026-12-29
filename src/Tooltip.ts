// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tooltip`: the kit's `Tooltip` with the look of Astryx 0.7.35
 * `Tooltip/useTooltip.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Tooltip` documents it. The
 * port holds only whether the tooltip shows. Pass `describesTrigger` for text
 * that adds to the trigger's name.
 *
 * The kit's tooltip ignores touch, so the port adds `touchTrigger: "tap"`, for
 * a trigger that does nothing else.
 *
 * `hasHoverIndication` is off by default, where Astryx underlines a child that
 * is bare text: here the trigger is a button or a link the caller draws.
 *
 * Left out: the tap that opens a disabled trigger's tooltip under `auto`;
 * `focusTrigger`; `anchorRef`'s sibling mode.
 */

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
  classOf,
  cssSize,
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { POPOVER_ENTRANCE, popoverPositionerStyles } from "./Popover.ts";
import { scopeOf } from "./scope.ts";
import { wholePixelPositioner } from "./wholePixelPositioner.ts";

export { TooltipProvider } from "effect/ui/kit/Tooltip";

// Copied from Astryx 0.7.35 `Tooltip/useTooltip.tsx`: `container` is the
// layer's surface, `content` its inner box. `wrapperContents` is from
// `Tooltip/Tooltip.tsx`, the box around the trigger that draws nothing, and so
// is `hoverIndication`.
const styles = stylex.create({
  wrapperContents: {
    display: "contents",
  },
  hoverIndication: {
    textDecorationLine: "underline",
    textDecorationStyle: "dashed",
    textDecorationColor: colorVars["--color-border-emphasized"],
    textUnderlineOffset: "2px",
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

export const tooltipSurface = [styles.container, styles.content];

/** Astryx's `--spacing-1`, in pixels, as the kit's `sideOffset`. */
export const TOOLTIP_GAP = 4;

const { open: _open, ...propsFields } = KitTooltip.TooltipProps.fields;

/** The kit's `TooltipProps` without `open`, which the tooltip holds. */
export const TooltipProps = Schema.Struct(propsFields);
export type TooltipProps = typeof TooltipProps.Type;

const TooltipMessage = UiSchema.TaggedEnum({
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
});

const TooltipTouchTrigger = Schema.Literals(["auto", "tap", "none"]);

export type TooltipTouchTrigger = typeof TooltipTouchTrigger.Type;

const HeldTooltip = Html.component({
  name: "AstryxTooltip",
  props: Schema.Struct({
    ...propsFields,
    isDefaultOpen: Schema.optional(Schema.Boolean),
    touchTrigger: Schema.optional(TooltipTouchTrigger),
    hasHoverIndication: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: TooltipMessage,
  restore: false,
}).make({
  init: ({ props }) => ({ open: props.isDefaultOpen ?? false }),
  update: {
    RequestedOpenTooltip: ($) => $.evolve({ open: true }),
    RequestedCloseTooltip: ($) => $.evolve({ open: false }),
  },
  parts: (p, model) => {
    const {
      touchTrigger,
      hasHoverIndication,
      isDefaultOpen: _initial,
      ...props
    } = p.props;
    return p.child(KitTooltip.Tooltip, {
      props: { ...props, open: model.open },
      onEmit: {
        RequestedOpen: () => TooltipMessage.RequestedOpenTooltip(),
        RequestedClose: () => TooltipMessage.RequestedCloseTooltip(),
      },
      parts: (tooltip) => ({
        ...tooltip,
        trigger: p.part(tooltip.trigger, (b) => {
          const trigger =
            hasHoverIndication === true
              ? b.class(classOf(styles.hoverIndication))
              : b;
          return touchTrigger === "tap"
            ? trigger.on("click", ({ pointerType }) =>
                pointerType === "touch"
                  ? model.open
                    ? TooltipMessage.RequestedCloseTooltip()
                    : TooltipMessage.RequestedOpenTooltip()
                  : undefined,
              )
            : trigger;
        }),
      }),
    });
  },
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
  readonly isDefaultOpen?: boolean | undefined;
  /** The width at which the text wraps, padding included; 300 pixels by default. */
  readonly maxWidth?: number | string | undefined;
  /**
   * `tap` opens the tooltip on a tap of the trigger, and the next tap closes
   * it. `auto`, the default, and `none` leave the tap to the trigger.
   */
  readonly touchTrigger?: TooltipTouchTrigger | undefined;
  /** A dashed underline on a trigger drawn as text; false by default. */
  readonly hasHoverIndication?: boolean | undefined;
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
      ...options.props,
      collisionPadding: layerGutter(
        scopeOf(h),
        options.props?.collisionPadding,
      ),
      isDefaultOpen: options.isDefaultOpen,
      touchTrigger: options.touchTrigger,
      hasHoverIndication: options.hasHoverIndication,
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
        popoverPositionerStyles.base,
        wholePixelPositioner(tooltip.side, tooltip.align),
      ]),
    )
    .children(
      tooltip
        .popup(
          withStyleX(withThemeProps(elementOf(h, "div"), "tooltip", {}), [
            styles.container,
            styles.content,
            maxWidth !== undefined && styles.contentMaxWidth(cssSize(maxWidth)),
            POPOVER_ENTRANCE[tooltip.side],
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
  isEnabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The tooltip holds `open` and grants the kit's requests.",
  },
  isOpen: {
    rule: "kit-owns-it",
    reason: "The tooltip holds `open` and grants the kit's requests.",
  },
} satisfies OmittedProps;
