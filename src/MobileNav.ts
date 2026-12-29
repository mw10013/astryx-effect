// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's mobile navigation drawer on the kit's controlled Drawer. Set
 * `side` explicitly when it should follow the placement of a custom toggle.
 */
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import type * as View from "effect/ui/View";

import { layerStructureReset } from "./Dialog.ts";
import type { DrawerParts, DrawerSide } from "./Drawer.ts";
import { Heading } from "./Heading.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

// Copied from Astryx 0.7.35 `MobileNav/MobileNav.tsx`, with
// the kit's backdrop part for `::backdrop` and its starting and ending styles
// for `@starting-style` and the close.
const drawerStyles = stylex.create({
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: colorVars["--color-overlay"],
    opacity: {
      default: "calc(1 - var(--drawer-swipe-progress, 0))",
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0.01s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  drawer: {
    "--_mobile-nav-offscreen": {
      default: "100%",
      ':is([dir="rtl"] *)': "-100%",
    },
    position: "fixed",
    top: 0,
    bottom: 0,
    insetInlineEnd: 0,
    width: 320,
    maxWidth: "85vw",
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    boxSizing: "border-box",
    overflow: "hidden",
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    outline: "none",
    transform: {
      default: "translateX(var(--drawer-swipe-movement-x, 0px))",
      ":is([data-starting-style], [data-ending-style])":
        "translateX(var(--_mobile-nav-offscreen))",
    },
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor} + ${reducedMotionTransform.settle})`,
      "@media (prefers-reduced-motion: reduce)": "0.01s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  start: {
    "--_mobile-nav-offscreen": {
      default: "-100%",
      ':is([dir="rtl"] *)': "100%",
    },
    insetInlineStart: 0,
    insetInlineEnd: "auto",
    borderInlineStartWidth: 0,
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
  width: (width: string) => ({ width }),
  close: { marginInlineStart: "auto" },
  content: { display: "flex", flexDirection: "column", height: "100%" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: spacingVars["--spacing-12"],
    paddingInline: spacingVars["--spacing-2"],
    flexShrink: 0,
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  headerText: { marginInlineStart: spacingVars["--spacing-1"] },
  nav: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    touchAction: "pan-y pinch-zoom",
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
  },
});

export interface MobileNavLookProps<M, R = never> {
  readonly header?: View.Input<M, R>;
  readonly children: View.Input<M, R>;
  readonly width?: number | undefined;
  readonly side?: DrawerSide | undefined;
  readonly label?: string | undefined;
  readonly "data-testid"?: string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const MobileNavOmittedProps = {
  isOpen: { rule: "kit-owns-it", reason: "The kit's props.open." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's RequestedOpen and RequestedClose events.",
  },
  ref: { rule: "react-runtime", reason: "A React ref." },
  className: { rule: "kit-owns-it", reason: "Use xstyle." },
  style: { rule: "kit-owns-it", reason: "Use xstyle." },
} satisfies OmittedProps;

export type MobileNavProps<M, R = never> = MobileNavLookProps<M, R> &
  Pick<
    View.Child.Options<KitDrawer.DrawerProps, KitDrawer.DrawerEvents, M>,
    "key" | "props" | "onEmit"
  > & {
    readonly renderTrigger?:
      | ((trigger: DrawerParts["trigger"]) => View.Input<M, R>)
      | undefined;
  };

export const mobileNavPanel = <M, R>(
  h: Html.H<M>,
  nav: DrawerParts,
  options: Omit<MobileNavLookProps<M, R>, "children">,
  children: readonly View.Input<M, R>[],
  modal = true,
) => {
  const side = options.side ?? "end";
  const label =
    options.label ??
    (typeof options.header === "string" ? options.header : "Navigation");
  return nav.portal(elementOf(h, "div"))?.children(
    modal &&
      nav.backdrop(withStyleX(elementOf(h, "div"), drawerStyles.backdrop)),
    nav
      .popup(
        withStyleX(
          withThemeProps(elementOf(h, "div"), "mobile-nav-drawer", { side }),
          [
            layerTextReset.reset,
            layerStructureReset.reset,
            overlayPaddingReset.reset,
            drawerStyles.drawer,
            side === "start" && drawerStyles.start,
            options.width !== undefined &&
              drawerStyles.width(`${String(options.width)}px`),
            options.xstyle,
          ],
        ),
      )
      .attr("aria-label", label)
      .attr("data-testid", options["data-testid"])
      .children(
        nav
          .content(withStyleX(elementOf(h, "div"), drawerStyles.content))
          .children(
            withStyleX(elementOf(h, "div"), drawerStyles.header).children(
              typeof options.header === "string"
                ? Heading(h, {
                    level: 2,
                    xstyle: drawerStyles.headerText,
                  }).children(options.header)
                : options.header,
              IconButton(h, {
                label: "Close navigation",
                variant: "ghost",
                icon: Icon(h, { icon: "close", size: "sm" }),
                element: nav.close(elementOf(h, "button")),
                xstyle: drawerStyles.close,
              }),
            ),
            withStyleX(elementOf(h, "nav"), drawerStyles.nav)
              .attr("aria-label", label)
              .children(...children),
          ),
      ),
  );
};

export const MobileNav = <M, R = never>(
  h: Html.H<M>,
  options: MobileNavProps<M, R>,
) =>
  KitDrawer.Drawer(h, {
    key: options.key,
    props: {
      ...options.props,
      swipeDirection: options.side === "start" ? "left" : "right",
    },
    onEmit: options.onEmit,
    view: (nav) =>
      h.div.children(
        options.renderTrigger?.(nav.trigger),
        mobileNavPanel(
          h,
          nav,
          options,
          [options.children],
          options.props.modal !== false,
        ),
      ),
  });
