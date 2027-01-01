// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `InfoTip`, its look ported from Astryx 0.7.35
 * `InfoTip/InfoTip.tsx` and drawn on the kit's `Tooltip`: a small round "i"
 * button whose help previews on hover and keyboard focus and pins open on a
 * press, the toggletip pattern. The trigger's style is copied from Astryx's
 * file, which keeps it private; the surface is `Tooltip`'s, and the glyph is
 * the registry's `info`, so a theme can replace it.
 *
 * The preview is the kit's, as `effect/ui/kit/Tooltip` documents it: the
 * hover delay, 600 by default, keyboard focus, the pointer's path to the
 * popup, and the placement. The button's own click, Enter or Space included,
 * pins the help, with `aria-expanded="true"`, and the next one closes it.
 * Every close the kit asks for ends the pin: Escape, a press outside, and
 * focus leaving. The kit also asks to close `closeDelay` after the pointer
 * leaves, so a pinned tip makes that wait endless. The help is the button's
 * accessible description. Each tip is an instance, so two under one parent
 * each need a `key`.
 *
 * Left out: the trigger's `aria-controls`, since the kit keeps the popup's
 * id to itself, and the stop that keeps a
 * press from reaching a clickable row around the button.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitTooltip from "effect/ui/kit/Tooltip";
import * as UiSchema from "effect/ui/UiSchema";

import { Announcement } from "./Announcement.ts";
import { Icon, type IconSize } from "./Icon.ts";
import {
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { scopeReads } from "./scope.ts";
import { TOOLTIP_GAP, tooltipLayer } from "./Tooltip.ts";

// Copied from Astryx 0.7.35 `InfoTip/InfoTip.tsx`. `wrapper` draws nothing,
// so the button lays out as the caller's child.
const styles = stylex.create({
  wrapper: {
    display: "contents",
  },
  trigger: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    verticalAlign: "middle",
    padding: spacingVars["--spacing-0-5"],
    margin: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    borderRadius: radiusVars["--radius-full"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: {
      default: colorVars["--color-icon-secondary"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        default: null,
        "@media (hover: hover)": colorVars["--color-icon-primary"],
      },
    },
    transitionProperty: "color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

/** The kit's wait after the pointer leaves a pinned tip, which never ends. */
const PINNED_CLOSE_DELAY = Number.MAX_SAFE_INTEGER;

const InfoTipMessage = UiSchema.TaggedEnum({
  RequestedOpenInfoTip: {},
  RequestedCloseInfoTip: {},
  PressedInfoTip: {},
});

/**
 * The kit's `Tooltip` with whether the help shows and whether a press pinned
 * it in its Model. Its trigger part adds the press and `aria-expanded`.
 */
const HeldInfoTip = Html.component({
  name: "AstryxInfoTip",
  model: Schema.Struct({ shown: Schema.Boolean, pinned: Schema.Boolean }),
  message: InfoTipMessage,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({ shown: false, pinned: false }),
  update: {
    RequestedOpenInfoTip: ($) => $.evolve({ shown: true }),
    RequestedCloseInfoTip: ($) => $.evolve({ shown: false, pinned: false }),
    PressedInfoTip: ($) =>
      $.evolve({ shown: !$.model.pinned, pinned: !$.model.pinned }),
  },
  parts: (p, model) =>
    p.child(KitTooltip.Tooltip, {
      props: {
        open: model.shown,
        closeOnClick: false,
        describesTrigger: true,
        sideOffset: TOOLTIP_GAP,
        collisionPadding: layerGutter(p.reads.scope),
        ...(model.pinned && { closeDelay: PINNED_CLOSE_DELAY }),
      },
      onEmit: {
        RequestedOpen: () => InfoTipMessage.RequestedOpenInfoTip(),
        RequestedClose: () => InfoTipMessage.RequestedCloseInfoTip(),
      },
      parts: (tooltip) => ({
        ...tooltip,
        pinned: model.pinned,
        trigger: p.part(tooltip.trigger, (b) =>
          b
            .attr("aria-expanded", model.pinned ? "true" : "false")
            .on("click", () => InfoTipMessage.PressedInfoTip()),
        ),
      }),
    }),
});

/** The props that draw the tip, with Astryx's names and values. */
export interface InfoTipLookProps {
  /** The help, short and plain. */
  readonly content: string;
  /** The button's accessible name; "More information" by default. */
  readonly label?: string | undefined;
  /** The icon's size, `sm` (16px) by default. */
  readonly size?: IconSize | undefined;
  /** StyleX styles merged after the button's own, for layout. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface InfoTipProps extends InfoTipLookProps {
  /** Names the instance under its parent; two tips there each need one. */
  readonly key?: string | undefined;
}

/** An "i" button whose help previews on hover and focus and pins on a press. */
export const InfoTip = <M>(h: Html.H<M>, props: InfoTipProps) =>
  HeldInfoTip(h, {
    key: props.key,
    view: (tooltip) =>
      withStyleX(elementOf(h, "div"), styles.wrapper).children(
        withStyleX(tooltip.trigger(elementOf(h, "button")), [
          focusOutlineStyles.focusVisible,
          styles.trigger,
          touchHitAreaStyles.layer,
          touchHitAreaStyles.inline,
          props.xstyle,
        ])
          .attrs({
            type: "button",
            "aria-label": props.label ?? "More information",
          })
          .children(Icon(h, { icon: "info", size: props.size ?? "sm" })),
        tooltipLayer(h, tooltip, props.content),
        Announcement(h, {
          message: tooltip.pinned ? props.content : undefined,
        }),
      ),
  });

export const InfoTipOmittedProps = {} satisfies OmittedProps;
