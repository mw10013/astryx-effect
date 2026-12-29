// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Drawer` and `DrawerHeader`: the kit's `Drawer` with the look of
 * Astryx 0.7.35 `Drawer/Drawer.tsx` and `Drawer/DrawerHeader.tsx`. `Dialog.ts`
 * draws the padding and the header.
 *
 * The behavior is the kit's, as `effect/ui/kit/Drawer` documents it.
 *
 * Left out: the side latched while the drawer slides out, so a caller that
 * flips `side` as it closes sees the panel jump; the swipe's mirroring under
 * right-to-left; the settled open of a drawer present on page load; the
 * touch entrance hold, `ModalAnnounceProvider` and the toast outlet.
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
import type * as Types from "effect/Types";
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import type * as View from "effect/ui/View";

import {
  type DialogHeaderProps,
  layerStructureReset,
  overlayContainer,
  overlayHeader,
} from "./Dialog.ts";
import {
  cssSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export type DrawerSide = "start" | "end";

/** The kit drawer's parts, which a drawer's content draws with. */
export type DrawerParts = Component.Headless.Parts<typeof KitDrawer.Drawer>;

const MOBILE_BREAKPOINT = 640;
// Material's mobile drawer leaves a 56dp reveal of the page.
const MOBILE_PAGE_REVEAL = 56;
const WIDTH = "--_drawer-width";

// Copied from Astryx 0.7.35 `Drawer/Drawer.tsx`, with the kit's backdrop part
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
  fullWidthOnMobile: {
    width: {
      default: null,
      [`@media (max-width: ${String(MOBILE_BREAKPOINT)}px)`]: "100dvw",
    },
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
  /** Names a drawer without a `DrawerHeader`, whose title wins over it. */
  readonly label?: string | undefined;
  /** The edge the drawer slides from, `end` by default. */
  readonly side?: DrawerSide | undefined;
  /**
   * The width, 400 by default; numbers are pixels. Below 640px the drawer
   * leaves 56px of the page in sight.
   */
  readonly width?: number | string | undefined;
  /** Covers the viewport at phone widths. */
  readonly experimental?:
    | { readonly isFullWidthOnMobile?: boolean | undefined }
    | undefined;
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
  hasScrim: {
    rule: "kit-owns-it",
    reason: "The scrim follows the kit's `props.modal`; `false` draws none.",
  },
  purpose: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.disablePointerDismissal`; the caller refuses an `escape-key` close.",
  },
} satisfies OmittedProps;

/**
 * The kit's `Drawer` with Astryx's look. `view` draws its content, usually a
 * `Layout` with a `DrawerHeader`, from the kit's parts.
 */
export const Drawer = <M, R = never>(
  h: Html.H<M>,
  props: DrawerProps<M>,
  view: (drawer: DrawerParts) => View.Content<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const side = props.side ?? "end";
  const width = props.width ?? 400;
  return KitDrawer.Drawer(h, {
    key: props.key,
    props: {
      ...props.props,
      swipeDirection: side === "end" ? "right" : "left",
    },
    onEmit: props.onEmit,
    view: (drawer) =>
      h.div(
        drawer.portal(h.div)?.children(
          props.props.modal !== false &&
            drawer.backdrop(withStyleX(elementOf(h, "div"), styles.scrim)),
          drawer
            .popup(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "drawer", { side }),
                [
                  layerTextReset.reset,
                  layerStructureReset.reset,
                  styles.dialog,
                  props.experimental?.isFullWidthOnMobile === true &&
                    styles.fullWidthOnMobile,
                  overlayPaddingReset.reset,
                  side === "start" ? styles.start : styles.end,
                  styles.slide,
                  props.xstyle,
                ],
                {
                  [WIDTH]: cssSize(width),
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
                .children(view(drawer)),
            ),
        ),
      ),
  });
};

/** A drawer's header: Astryx's `DrawerHeader`, which mirrors `DialogHeader`. */
export type DrawerHeaderProps<M, R = never> = DialogHeaderProps<M, R>;

export const DrawerHeaderOmittedProps = {
  onOpenChange: {
    rule: "kit-owns-it",
    reason:
      "The close button is the kit's `close` part, which emits `RequestedClose`; `hasClose` draws it.",
  },
} satisfies OmittedProps;

/**
 * A drawer's header, in a `LayoutHeader`: the title, its subtitle, and a close
 * button. The title names the drawer and the subtitle describes it. Returns the
 * header's root builder.
 */
export const DrawerHeader = <M, R = never>(
  h: Html.H<M>,
  drawer: DrawerParts,
  props: DrawerHeaderProps<M, R>,
): ElementOf<M, "div", R> =>
  overlayHeader(
    h,
    {
      kind: "drawer",
      title: (title) => drawer.title(title),
      subtitle: (subtitle) => drawer.description(subtitle),
      close: drawer.close(h.button),
    },
    props,
  );
