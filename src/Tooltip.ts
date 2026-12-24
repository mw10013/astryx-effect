// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tooltip`, its look ported from Astryx 0.7.23
 * `Tooltip/useTooltip.tsx` and drawn on the kit's `Tooltip`. The surface's
 * and the content's styles are copied from Astryx's file, which keeps them
 * private; the entrance is Astryx's exported `layerAnimations`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Tooltip` documents it: the
 * hover and focus timing, Escape, the `TooltipProvider` group, the
 * placement, and the trigger rules (a `<button>` or an `<a href>`). Its
 * props, `open` aside, are the kit's `TooltipProps`, and `view` draws the
 * trigger with the kit's `trigger` part. Astryx's `content` is the text.
 * Unless `props` says otherwise, the tooltip keeps Astryx's gutter from the
 * viewport's edges, `collisionPadding` `LAYER_GUTTER`.
 *
 * As Astryx's, the tooltip is its trigger's accessible description unless
 * its text repeats the trigger's name: its `aria-label`, or the text a
 * screen reader reads in it. The port reads that name from what `view`
 * draws and passes the kit `describesTrigger` accordingly, unless the
 * caller sets it. A name from `aria-labelledby` isn't compared, as Astryx
 * doesn't compare it, and neither is text a child component draws, so
 * those tooltips describe their triggers.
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
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitTooltip from "effect/ui/kit/Tooltip";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { wholePixelPositioner } from "./wholePixelPositioner.ts";

export { TooltipProvider } from "effect/ui/kit/Tooltip";

// Copied from Astryx 0.7.23 `Tooltip/useTooltip.tsx`: `container` is the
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
  PressedEscapeTooltip: {},
});

/**
 * The kit's `Tooltip` with `open` in its Model, which grants each request,
 * and whether an Escape went down while it was open. Its parts are the kit's.
 */
const HeldTooltip = Html.component({
  name: "AstryxTooltip",
  props: TooltipProps,
  model: Schema.Struct({ open: Schema.Boolean, escaping: Schema.Boolean }),
  message: TooltipMessage,
  restore: false,
}).make({
  init: () => ({ open: false, escaping: false }),
  update: {
    RequestedOpenTooltip: ($) => $.evolve({ open: true }),
    RequestedCloseTooltip: ($) => $.evolve({ open: false, escaping: false }),
    PressedEscapeTooltip: ($) => $.evolve({ escaping: true }),
  },
  // The kit closes on an Escape nothing cancelled, and keeps it from a dialog
  // around the tooltip. A pane's shortcuts cancel it first, so a cancelled
  // one closes the tooltip here, unless it opened during the key, as when a
  // menu's Escape moves focus to the trigger.
  subscriptions: ({ model }) => [
    model.open &&
      HtmlSubscription.onDocument(
        "keydown",
        ({ key, composing }) =>
          key === "Escape" && !composing
            ? TooltipMessage.PressedEscapeTooltip()
            : undefined,
        { capture: true },
      ),
    model.open &&
      HtmlSubscription.onDocument("keydown", ({ key, defaultPrevented }) =>
        key === "Escape" && defaultPrevented && model.escaping
          ? TooltipMessage.RequestedCloseTooltip()
          : undefined,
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
  /**
   * The kit's props, `open` aside. `describesTrigger`, when left out, is
   * whether `content` adds to the trigger's name, as Astryx decides it.
   */
  readonly props?: TooltipProps | undefined;
  /** Draws the trigger with `tooltip.trigger`. */
  readonly view: (tooltip: TooltipParts) => View.Input<M, R>;
}

/**
 * The text a screen reader reads in `nodes`, as Astryx's `visibleText`
 * reads it: `aria-hidden` and `hidden` content left out, an image's `alt`,
 * an inner `aria-label` and an svg's `title` counted. None when a child
 * component or a slot draws some of it, since its text isn't known here.
 */
const visibleText = (
  nodes: readonly View.Node<unknown, unknown>[],
): Option.Option<string> => {
  let text = "";
  for (const node of nodes) {
    if (node._tag === "Text") {
      text += node.text;
    } else if (node._tag !== "Element") {
      return Option.none();
    } else if (node.attrs["aria-hidden"] === "true" || "hidden" in node.attrs) {
      continue;
    } else if (node.tag === "img" && "alt" in node.attrs) {
      text += ` ${node.attrs.alt} `;
    } else if ("aria-label" in node.attrs) {
      text += ` ${node.attrs["aria-label"]} `;
    } else if (node.tag === "svg") {
      const title = node.children.find(
        (child) => child._tag === "Element" && child.tag === "title",
      );
      const titleText =
        title === undefined || title._tag !== "Element"
          ? Option.some("")
          : visibleText(title.children);
      if (Option.isNone(titleText)) return titleText;
      text += ` ${titleText.value} `;
    } else {
      const inner = visibleText(node.children);
      if (Option.isNone(inner)) return inner;
      text += inner.value;
    }
  }
  return Option.some(text.replaceAll(/\s+/gu, " ").trim());
};

/**
 * The trigger's accessible name as Astryx's `Tooltip` reads it: its
 * `aria-label`, else its visible text. None when `aria-labelledby` names
 * it, as Astryx doesn't compare that name.
 */
const nameOf = (
  trigger: View.Element<unknown, unknown>,
): Option.Option<string> => {
  if ("aria-labelledby" in trigger.attrs) return Option.none();
  const label = trigger.attrs["aria-label"]?.trim() ?? "";
  return label === "" ? visibleText(trigger.children) : Option.some(label);
};

const PROBE = "data-astryx-tooltip-probe";

/** The element in `nodes` that carries the probe, with its children. */
const findProbed = (
  nodes: readonly View.Node<unknown, unknown>[],
): Option.Option<View.Element<unknown, unknown>> => {
  for (const node of nodes) {
    if (node._tag !== "Element") continue;
    if (PROBE in node.attrs) return Option.some(node);
    const inner = findProbed(node.children);
    if (Option.isSome(inner)) return inner;
  }
  return Option.none();
};

/**
 * Whether `content` repeats the name of the trigger `view` draws. `view`
 * runs once with a trigger part that only marks its element, so the
 * trigger is read with every child the caller gives it.
 */
const repeatsTriggerName = <M, R>(
  view: TooltipOptions<M, R>["view"],
  content: string,
) => {
  const probe = ((
    builder: View.ElementBuilder<unknown, unknown, unknown, string>,
  ) => builder.attr(PROBE, "")) as unknown as TooltipTrigger;
  const text = content.trim();
  return (
    text !== "" &&
    Option.contains(
      Option.flatMap(
        findProbed(View.children([view({ trigger: probe, open: false })])),
        nameOf,
      ),
      text,
    )
  );
};

/**
 * A tooltip with Astryx's look on the kit's behavior. `view` draws the
 * trigger, and the tooltip draws its popup after it, both in Astryx's
 * `display: contents` wrapper, so the trigger lays out as the wrapper's
 * parent's child. The popup is in the page only while it shows, or always
 * while it describes the trigger, whose description it holds.
 */
export const Tooltip = <M, R = never>(
  h: Html.H<M>,
  options: TooltipOptions<M, R>,
) => {
  const describesTrigger =
    options.props?.describesTrigger ??
    !repeatsTriggerName(options.view, options.content);
  return HeldTooltip(h, {
    key: options.key,
    props: {
      collisionPadding: LAYER_GUTTER,
      ...options.props,
      describesTrigger,
    },
    view: (tooltip) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        options.view({ trigger: tooltip.trigger, open: tooltip.open }),
        (tooltip.open || describesTrigger) &&
          tooltipLayer(h, tooltip, options.content),
      ),
  });
};

/**
 * The kit tooltip's positioner and popup with Astryx's surface, `content`
 * its text, for a port that holds the kit's `Tooltip` itself.
 */
export const tooltipLayer = <M>(
  h: Html.H<M>,
  tooltip: KitParts,
  content: string,
) =>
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
          withStyleX(withThemeProps(elementOf(h, "div"), "tooltip", {}), [
            styles.container,
            styles.content,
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
