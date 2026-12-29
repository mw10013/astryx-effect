// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx 0.7.35 Overlay and OverlayScrim on a native container.
 * The overlay is visible by default. isOpen overrides showOn. Hover modes
 * also reveal it on focus. The app supplies isOpen for tap-to-toggle.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { mediaSurface } from "./mediaSurface.ts";
import { overlayScope } from "./overlayScope.stylex.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex.ts";

export type OverlayScrimMode = "dark" | "light" | false;
export type OverlayPosition = "fill" | "bottom" | "top";
export type OverlayAlign = "start" | "center" | "end";
export type OverlayShowOn = "hover" | "always" | "focus" | "hover-or-focus";

const FADE = durationVars["--duration-fast"];
const FADE_UNLESS_REDUCED = `calc(${FADE} * ${reducedMotionTransform.factor})`;
const CLIP_DELAY_ON_HIDE = `0s, 0s, 0s, ${FADE_UNLESS_REDUCED}`;
const CLIP_DELAY_ON_HOVER = `0s, 0s, 0s, calc(1ms * ${reducedMotionTransform.factor})`;

const styles = stylex.create({
  root: { position: "relative", overflow: "clip" },
  adoptRadius: { borderRadius: "var(--_overlay-radius, 0px)" },
  base: {
    position: "absolute",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-2"],
    padding: spacingVars["--spacing-3"],
    pointerEvents: "none",
    transitionProperty: "opacity, visibility, transform, clip-path",
    transitionDuration: {
      default: `${FADE_UNLESS_REDUCED}, ${FADE_UNLESS_REDUCED}, ${FADE_UNLESS_REDUCED}, 0s`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionBehavior: "allow-discrete",
    transitionTimingFunction: easeVars["--ease-standard"],
  },

  fill: { inset: 0 },
  bottom: { insetInline: 0, bottom: 0 },
  top: { insetInline: 0, top: 0 },

  alignStart: { alignItems: "flex-start", justifyContent: "flex-start" },
  alignCenter: { alignItems: "center", justifyContent: "center" },
  alignEnd: { alignItems: "flex-end", justifyContent: "flex-start" },

  scrimDark: { backgroundColor: colorVars["--color-overlay"] },
  scrimLight: { backgroundColor: "color-mix(in srgb, white 60%, transparent)" },

  hidden: { opacity: 0, visibility: "hidden" },
  hiddenBottom: { transform: "translateY(100%)" },
  hiddenTop: { transform: "translateY(-100%)" },

  visible: {
    opacity: 1,
    visibility: "visible",
    pointerEvents: "auto",
    transform: "translateY(0)",
    "@starting-style": {
      opacity: 0,
    },
  },

  visibleFromBottom: {
    "@starting-style": {
      opacity: 0,
      transform: "translateY(100%)",
    },
  },
  visibleFromTop: {
    "@starting-style": {
      opacity: 0,
      transform: "translateY(-100%)",
    },
  },

  hoverReveal: {
    clipPath: {
      default: "inset(50%)",
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover)": "none",
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: "none",
    },
    transitionDelay: {
      default: CLIP_DELAY_ON_HIDE,
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover) and (prefers-reduced-motion: no-preference)":
          CLIP_DELAY_ON_HOVER,
        "@media (hover: hover) and (prefers-reduced-motion: reduce)": "0s",
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: "0s",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    opacity: {
      default: 0,
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover)": 1,
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: 1,
    },
    pointerEvents: {
      default: "none",
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover)": "auto",
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: "auto",
    },
  },

  hoverRevealBottom: {
    transform: {
      default: "translateY(100%)",
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover)": "translateY(0)",
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: "translateY(0)",
    },
  },
  hoverRevealTop: {
    transform: {
      default: "translateY(-100%)",
      [stylex.when.ancestor(":hover", overlayScope)]: {
        "@media (hover: hover)": "translateY(0)",
      },
      [stylex.when.ancestor(":focus-within", overlayScope)]: "translateY(0)",
    },
  },

  focusReveal: {
    clipPath: {
      default: "inset(50%)",
      [stylex.when.ancestor(":focus-within", overlayScope)]: "none",
    },
    transitionDelay: {
      default: CLIP_DELAY_ON_HIDE,
      [stylex.when.ancestor(":focus-within", overlayScope)]: "0s",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    opacity: {
      default: 0,
      [stylex.when.ancestor(":focus-within", overlayScope)]: 1,
    },
    pointerEvents: {
      default: "none",
      [stylex.when.ancestor(":focus-within", overlayScope)]: "auto",
    },
  },

  focusRevealBottom: {
    transform: {
      default: "translateY(100%)",
      [stylex.when.ancestor(":focus-within", overlayScope)]: "translateY(0)",
    },
  },
  focusRevealTop: {
    transform: {
      default: "translateY(-100%)",
      [stylex.when.ancestor(":focus-within", overlayScope)]: "translateY(0)",
    },
  },
});

const alignStyles = {
  start: styles.alignStart,
  center: styles.alignCenter,
  end: styles.alignEnd,
};

const visibility = (
  isOpen: boolean | undefined,
  showOn: OverlayShowOn,
  position: OverlayPosition,
): stylex.StyleXArray<unknown> => {
  const top = position === "top";
  const bottom = position === "bottom";
  if (isOpen === false)
    return [
      styles.hidden,
      top && styles.hiddenTop,
      bottom && styles.hiddenBottom,
    ];
  if (isOpen === true || showOn === "always")
    return [
      styles.visible,
      top && styles.visibleFromTop,
      bottom && styles.visibleFromBottom,
    ];
  if (showOn === "focus")
    return [
      styles.focusReveal,
      top && styles.focusRevealTop,
      bottom && styles.focusRevealBottom,
    ];
  return [
    styles.hoverReveal,
    top && styles.hoverRevealTop,
    bottom && styles.hoverRevealBottom,
  ];
};

const AdoptChildRadius = Mount.make(
  "Overlay.AdoptChildRadius",
  {},
  (host: HTMLElement) =>
    Effect.sync(() => {
      const child = host.firstElementChild;
      const radius = child === null ? "" : getComputedStyle(child).borderRadius;
      host.style.setProperty("--_overlay-radius", radius);
      return Component.noop;
    }),
);

export interface OverlayProps<M, R = never> {
  readonly children?: View.Input<M, R>;
  readonly content: View.Input<M, R>;
  readonly showOn?: OverlayShowOn | undefined;
  readonly isOpen?: boolean | undefined;
  readonly scrim?: OverlayScrimMode | undefined;
  readonly position?: OverlayPosition | undefined;
  readonly align?: OverlayAlign | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const OverlayOmittedProps = {
  ref: sharedOmissions.ref,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

const addOverlayContent = <M, T extends Html.ContainerTag, R = never>(
  h: Html.H<M>,
  host: ElementOf<M, T, R>,
  props: OverlayProps<M, R>,
) => {
  if (props.content === null || props.content === undefined)
    return host.children(props.children);
  const {
    showOn = "always",
    isOpen,
    scrim = "dark",
    position = "fill",
    align = "end",
  } = props;
  return host.children(
    props.children,
    withStyleX(
      withThemeProps(elementOf(h, "div"), "overlay-scrim", { position }),
      [
        styles.base,
        styles[position],
        alignStyles[align],
        scrim === "dark" && styles.scrimDark,
        scrim === "light" && styles.scrimLight,
        visibility(isOpen, showOn, position),
      ],
    )
      .attr("inert", isOpen === false ? "" : undefined)
      .children(
        scrim === false
          ? props.content
          : mediaSurface(elementOf(h, "div"), scrim).children(props.content),
      ),
  );
};

/** The host's radius clips the scrim. Keep base content below the scrim in the host's stacking order. */
export const withOverlay = <M, T extends Html.ContainerTag, R = never>(
  h: Html.H<M>,
  host: ElementOf<M, T, R>,
  props: OverlayProps<M, R>,
) =>
  addOverlayContent(
    h,
    withStyleX(host, [overlayScope, styles.root, props.xstyle]),
    props,
  );

export const Overlay = <M, R = never>(
  h: Html.H<M>,
  props: OverlayProps<M, R>,
) =>
  addOverlayContent(
    h,
    withStyleX(withThemeProps(elementOf(h, "div"), "overlay", {}), [
      overlayScope,
      styles.root,
      styles.adoptRadius,
      props.xstyle,
    ]).onMount(AdoptChildRadius()),
    props,
  );
