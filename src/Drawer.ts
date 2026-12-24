// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Drawer` and `DrawerHeader`, ported from Astryx 0.7.23
 * `Drawer/Drawer.tsx` and `Drawer/DrawerHeader.tsx` to Effect UI view
 * functions over the kit's `Drawer`. The panel's and the content area's
 * styles are copied; the padding and the header are `Dialog`'s, which Astryx
 * mirrors.
 *
 * The behavior props, `key`, `props` and `onEmit`, and the parts the content
 * draws with are the kit's, as `effect/ui/kit/Drawer` documents them. The look
 * props keep Astryx's names. Astryx's `<dialog>` is the kit's popup, in the
 * top layer, with the kit's backdrop for `::backdrop`; the kit's starting and
 * ending styles stand for `@starting-style` and the slide out. `hasScrim`
 * picks the kit's mode: modal with a backdrop, or `modal: false` with no
 * close on a press outside or on focus leaving, so the page stays usable as
 * beside Astryx's popover. The kit's focus rules stand: focus moves to the
 * `initialFocus` part or the first field or button, and returns where it came
 * from on close. As in `Dialog`, under a header with a close button it moves
 * to the popup, not to that button; Astryx focuses the content area.
 * A touch swipe toward the drawer's edge asks to close, as the kit's drawer
 * does. The content area is the kit's `content` part and fills the drawer, so
 * a mouse or pen drag selects text, as in Astryx, and never swipes.
 *
 * Left out: the side latched while the drawer slides out, so a caller that
 * flips `side` as it closes sees the panel jump; the swipe's mirroring under
 * right-to-left; the settled open of a drawer present on page load; the
 * touch entrance hold, `ModalAnnounceProvider` and the toast outlet.
 * `Drawer` takes no `purpose: 'required'`: the kit's drawer has no
 * `role="alertdialog"`, and its caller refuses the `escape-key` close.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  shadowVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import type * as View from "effect/ui/View";

import {
  type DialogHeaderProps,
  drawContent,
  layerStructureReset,
  overlayContainer,
  overlayHeader,
} from "./Dialog.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export type DrawerSide = "start" | "end";

/**
 * Astryx's `DrawerPurpose` without `required`: `info` closes on Escape and a
 * press on the scrim, `form` on Escape only.
 */
export type DrawerPurpose = "form" | "info";

/** The kit drawer's parts, which a drawer's content draws with. */
export type DrawerParts = Component.Headless.Parts<typeof KitDrawer.Drawer>;

const MOBILE_BREAKPOINT = 640;
// Material's mobile drawer leaves a 56dp reveal of the page.
const MOBILE_PAGE_REVEAL = 56;
const WIDTH = "--_drawer-width";

// Copied from Astryx 0.7.23 `Drawer/Drawer.tsx`, with the kit's backdrop part
// for `::backdrop`, its starting and ending styles for `@starting-style` and
// the slide out, and the swipe's movement in the resting transform.
const styles = stylex.create({
  dialog: {
    position: "fixed",
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: 0,
    maxWidth: "100dvw",
    maxHeight: "none",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    boxShadow: shadowVars["--shadow-high"],
    overflow: "clip",
    outline: "none",
    insetBlockStart: 0,
    insetBlockEnd: 0,
    height: "100dvh",
    width: {
      default: `var(${WIDTH})`,
      [`@media (max-width: ${String(MOBILE_BREAKPOINT)}px)`]: `min(var(${WIDTH}), calc(100dvw - ${String(MOBILE_PAGE_REVEAL)}px))`,
    },
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor} + ${reducedMotionTransform.settle})`,
      "@media (prefers-reduced-motion: reduce)": "0.01s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  end: {
    "--_drawer-offscreen": {
      default: "100%",
      ':is([dir="rtl"] *)': "-100%",
    },
    insetInlineEnd: 0,
    insetInlineStart: "auto",
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
  },
  start: {
    "--_drawer-offscreen": {
      default: "-100%",
      ':is([dir="rtl"] *)': "100%",
    },
    insetInlineStart: 0,
    insetInlineEnd: "auto",
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
  slide: {
    transform: {
      default: "translateX(var(--drawer-swipe-movement-x, 0px))",
      ":is([data-starting-style], [data-ending-style])":
        "translateX(var(--_drawer-offscreen))",
    },
  },
  scrim: {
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
  content: {
    flexGrow: 1,
    minHeight: 0,
    width: "100%",
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    touchAction: "pan-y",
    outline: "none",
    backgroundColor: colorVars["--color-background-surface"],
  },
  contentSafeArea: {
    paddingBlockEnd:
      "calc(var(--container-padding-block-end, 0px) + env(safe-area-inset-bottom, 0px))",
  },
});

/** The props that draw the drawer, with Astryx's names and values. */
export interface DrawerLookProps {
  /** Names the drawer for assistive technology. */
  readonly label: string;
  /** The edge the drawer slides from, `end` by default. */
  readonly side?: DrawerSide | undefined;
  /**
   * The width, 400 by default; numbers are pixels. Below 640px the drawer
   * leaves 56px of the page in sight.
   */
  readonly width?: number | string | undefined;
  /**
   * `true` by default: a modal drawer over a scrim. `false` leaves the page
   * usable and closes only on Escape or the caller's close.
   */
  readonly hasScrim?: boolean | undefined;
  /**
   * How the drawer dismisses, `info` by default: `info` closes on Escape and
   * a press on the scrim, `form` on Escape only.
   */
  readonly purpose?: DrawerPurpose | undefined;
  /** The padding inside the drawer, on the spacing scale; the theme's when left out. */
  readonly padding?: SpacingStep | undefined;
  /** StyleX styles merged after the drawer's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Drawer`'s `key`, `props` and `onEmit`. */
export type DrawerProps<M> = DrawerLookProps &
  Pick<
    View.Child.Options<KitDrawer.DrawerProps, KitDrawer.DrawerEvents, M>,
    "key" | "props" | "onEmit"
  >;

export const DrawerOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content from the kit's parts.",
  },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  experimental: {
    rule: "out-of-scope",
    reason:
      "`isFullWidthOnMobile` is experimental, and Astryx may change or drop it in a patch.",
  },
} satisfies OmittedProps;

/**
 * The kit's `Drawer` with Astryx's look. `view` draws its content, usually a
 * `Layout` with a `DrawerHeader`, from the kit's parts.
 */
export const Drawer = <M>(
  h: Html.H<M>,
  props: DrawerProps<M>,
  view: (drawer: DrawerParts) => View.Content<M>,
) => {
  const side = props.side ?? "end";
  const hasScrim = props.hasScrim ?? true;
  const width = props.width ?? 400;
  return KitDrawer.Drawer(h, {
    key: props.key,
    props: {
      ...props.props,
      swipeDirection: side === "end" ? "right" : "left",
      ...(hasScrim
        ? props.purpose === "form" && { disablePointerDismissal: true }
        : { modal: false, disablePointerDismissal: true }),
    },
    onEmit: props.onEmit,
    view: (drawer) => {
      const portal = drawer.portal(h.div);
      if (portal === undefined) return h.div();
      const { content, focusesPopup } = drawContent(drawer, view);
      const popup = drawer
        .popup(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "drawer", { side }),
            [
              layerTextReset.reset,
              layerStructureReset.reset,
              styles.dialog,
              overlayPaddingReset.reset,
              side === "start" ? styles.start : styles.end,
              styles.slide,
              props.xstyle,
            ],
            {
              [WIDTH]: typeof width === "number" ? `${String(width)}px` : width,
            },
          ).attr("aria-label", props.label),
        )
        .children(
          drawer
            .content(
              withStyleX(elementOf(h, "div"), [
                styles.content,
                ...overlayContainer("drawer", props.padding),
                styles.contentSafeArea,
              ]),
            )
            .children(content),
        );
      return h.div(
        portal.children(
          hasScrim &&
            drawer.backdrop(withStyleX(elementOf(h, "div"), styles.scrim)),
          focusesPopup ? drawer.initialFocus(popup) : popup,
        ),
      );
    },
  });
};

/** A drawer's header: Astryx's `DrawerHeader`, which mirrors `DialogHeader`. */
export type DrawerHeaderProps<M> = DialogHeaderProps<M>;

export const DrawerHeaderOmittedProps = {
  onOpenChange: {
    rule: "kit-owns-it",
    reason:
      "The close button is the kit's `close` part, which emits `RequestedClose`; `hasClose` draws it.",
  },
} satisfies OmittedProps;

/**
 * A drawer's header, in a `LayoutHeader`: the title, its subtitle, and a close
 * button, the kit's `close` part. The title doesn't name the drawer;
 * `Drawer`'s `label` does. Returns the header's root builder.
 */
export const DrawerHeader = <M>(
  h: Html.H<M>,
  drawer: DrawerParts,
  props: DrawerHeaderProps<M>,
): ElementOf<M, "div"> =>
  overlayHeader(
    h,
    {
      kind: "drawer",
      owner: drawer,
      title: (title) => title,
      subtitle: (subtitle) => subtitle,
      close: drawer.close(h.button),
    },
    props,
  );
