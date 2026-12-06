// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tooltip`, its look ported from Astryx 0.7.19
 * `Tooltip/useTooltip.tsx` and drawn on the kit's `Tooltip`. The surface's
 * and the content's styles are copied from Astryx's file, which keeps them
 * private; the entrance is Astryx's exported `layerAnimations`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Tooltip` documents it: the
 * hover and focus timing, Escape, the `TooltipProvider` group, the
 * placement, and the trigger rules (a `<button>` or an `<a href>`). Its
 * props, `open` aside, are the kit's `TooltipProps`, and `view` draws the
 * trigger with the kit's `trigger` part. Astryx's `content` is the text.
 *
 * The kit's tooltip is controlled. No caller in this app decides when a
 * tooltip shows, so this one holds `open` in its own Model and grants every
 * `RequestedOpen` and `RequestedClose`, as Effect UI puts state nobody
 * outside decides in the component's Model. Each tooltip is an instance, so
 * two under one parent each need a `key`.
 *
 * Left out: Astryx's arrowless surface keeps no arrow part; the touch tap
 * that opens it, the hover indication under a text trigger, `focusTrigger`,
 * and `anchorRef`'s sibling mode. The kit opens on keyboard focus and on
 * hover, and its `delay`, 600 by default, stays the kit's.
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
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitTooltip from "effect/ui/kit/Tooltip";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { wholePixelPositioner } from "./wholePixelPositioner.ts";

export { TooltipProvider } from "effect/ui/kit/Tooltip";

// Copied from Astryx 0.7.19 `Tooltip/useTooltip.tsx`: `container` is the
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
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Astryx's clearance, `--spacing-1`, is padding on the side
// facing the trigger, as the kit's `sideOffset` would be, so the pointer can
// cross it to the popup.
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
} as const satisfies Record<KitTooltip.TooltipSide, unknown>;

const { open: _open, ...propsFields } = KitTooltip.TooltipProps.fields;

/** The kit's `TooltipProps` without `open`, which the tooltip holds. */
export const TooltipProps = Schema.Struct(propsFields);
export type TooltipProps = typeof TooltipProps.Type;

const TooltipMessage = UiSchema.TaggedEnum({
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
});

/**
 * The kit's `Tooltip` with `open` in its Model, which grants each request.
 * Its parts are the kit's.
 */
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
  // The kit closes on an Escape nothing cancelled, and a pane's shortcuts
  // cancel it on the way up, so the open tooltip takes it on the way down.
  subscriptions: ({ model }) => [
    model.open &&
      HtmlSubscription.onDocument(
        "keydown",
        ({ key, composing }) =>
          key === "Escape" && !composing
            ? TooltipMessage.RequestedCloseTooltip()
            : undefined,
        { capture: true },
      ),
  ],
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
 * A tooltip with Astryx's look on the kit's behavior. `view` draws the
 * trigger, and the tooltip draws its popup after it, both in Astryx's
 * `display: contents` wrapper, so the trigger lays out as the wrapper's
 * parent's child. The popup is in the page only while it shows, or always
 * with `describesTrigger`, whose description it holds.
 */
export const Tooltip = <M, R = never>(
  h: Html.H<M>,
  options: TooltipOptions<M, R>,
) =>
  HeldTooltip(h, {
    key: options.key,
    props: options.props ?? {},
    view: (tooltip) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        options.view({ trigger: tooltip.trigger, open: tooltip.open }),
        (tooltip.open || options.props?.describesTrigger === true) &&
          tooltip
            .positioner(
              withStyleX(elementOf(h, "div"), [
                layerTextReset.reset,
                overlayPaddingReset.reset,
                positionerStyles.base,
                positionerStyles[tooltip.side],
                wholePixelPositioner(tooltip.side, tooltip.align),
              ]),
            )
            .children(
              tooltip
                .popup(
                  withStyleX(
                    withThemeProps(elementOf(h, "div"), "tooltip", {}),
                    [styles.container, styles.content, ENTRANCE[tooltip.side]],
                  ),
                )
                .children(options.content),
            ),
      ),
  });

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
