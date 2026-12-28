// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Content that shows when its container is hovered or holds the focus, such as
 * a row's actions: Astryx's `useContainerReveal` as two styles.
 * `containerReveal` goes on the container and `revealedContent` on what it
 * reveals, however deep inside:
 *
 * ```ts
 * HStack(h, { xstyle: containerReveal({ hoverDelay: 120 }) }).children(
 *   Text(h).children(file.name),
 *   HStack(h, { xstyle: revealedContent() }).children(actions),
 * );
 * ```
 *
 * It is CSS alone, so a hover sends no message. Revealed content stays in the
 * tab order and the accessibility tree, shows at once on focus, and always
 * shows where the primary pointer is a finger. At rest it is out of flow and
 * takes no room, unless `isLayoutPreserved`. Its nearest container alone
 * reveals it, and content outside every container always shows.
 *
 * Left out: `isEnabled`, which is leaving both styles off.
 */

import { durationVars, easeVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

// Copied from Astryx 0.7.35 `hooks/containerReveal.stylex.ts`, which it keeps
// private. The two held states leave out its `:hover` arms: in `stateInactive`
// they win over `:focus-within`, and a focused control under the pointer hides.
const REST_DELAY = `0s, ${durationVars["--duration-fast"]}`;

const HOVER_DELAY = "var(--_hover-delay, 0s)";

const styles = stylex.create({
  container: {
    "--_hover-delay": "0s",
    "--_reveal-opacity": {
      default: 0,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": 1,
      },
      ":focus-within": 1,
      "@media (pointer: coarse)": 1,
    },
    "--_reveal-position": {
      default: "absolute",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": "static",
      },
      ":focus-within": "static",
      "@media (pointer: coarse)": "static",
    },
    "--_reveal-delay": {
      default: REST_DELAY,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": `${HOVER_DELAY}, ${HOVER_DELAY}`,
      },
      ":focus-within": "0s, 0s",
      "@media (pointer: coarse)": "0s, 0s",
    },
    "--_reveal-delay-reduced": {
      default: "0s, 0s",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": `${HOVER_DELAY}, ${HOVER_DELAY}`,
      },
      ":focus-within": "0s, 0s",
      "@media (pointer: coarse)": "0s, 0s",
    },
    "--_conceal-opacity": {
      default: 1,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": 0,
      },
    },
    "--_fade-delay": {
      default: "0s",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": HOVER_DELAY,
      },
      ":focus-within": "0s",
      "@media (pointer: coarse)": "0s",
    },
  },
  stateInactive: {
    "--_reveal-opacity": {
      default: 0,
      ":focus-within": 1,
      "@media (pointer: coarse)": 1,
    },
    "--_reveal-position": {
      default: "absolute",
      ":focus-within": "static",
      "@media (pointer: coarse)": "static",
    },
    "--_reveal-delay": {
      default: REST_DELAY,
      ":focus-within": "0s, 0s",
      "@media (pointer: coarse)": "0s, 0s",
    },
    "--_reveal-delay-reduced": "0s, 0s",
    "--_conceal-opacity": 1,
    "--_fade-delay": "0s",
  },
  stateActive: {
    "--_reveal-opacity": 1,
    "--_reveal-position": "static",
    "--_reveal-delay": "0s, 0s",
    "--_reveal-delay-reduced": "0s, 0s",
    "--_conceal-opacity": 0,
    "--_fade-delay": "0s",
  },
  hoverDelay: (delay: string) => ({ "--_hover-delay": delay }),
  reveal: {
    transitionProperty: "opacity, position",
    transitionDuration: {
      default: `${durationVars["--duration-fast"]}, 0s`,
      "@media (prefers-reduced-motion: reduce)": "0s, 0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionBehavior: "allow-discrete",
    transitionDelay: {
      default: "var(--_reveal-delay, 0s, 0s)",
      "@media (prefers-reduced-motion: reduce)":
        "var(--_reveal-delay-reduced, 0s, 0s)",
    },
    opacity: "var(--_reveal-opacity, 1)",
    position: "var(--_reveal-position, static)",
  },
  revealLayoutPreserved: {
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionDelay: "var(--_fade-delay, 0s)",
    opacity: "var(--_reveal-opacity, 1)",
  },
  conceal: {
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionDelay: "var(--_fade-delay, 0s)",
    opacity: "var(--_conceal-opacity, 1)",
  },
  contentShown: {
    opacity: 1,
    position: "static",
    transitionDelay: "0s",
  },
  contentHidden: {
    opacity: { default: 0, ":focus-within": 1 },
    position: { default: "absolute", ":focus-within": "static" },
    transitionDelay: "0s",
  },
  contentHiddenLayoutPreserved: {
    opacity: { default: 0, ":focus-within": 1 },
    transitionDelay: "0s",
  },
});

// StyleX's own type of an `xstyle` has no custom properties.
const asXstyle = (style: stylex.StyleXArray<unknown>) =>
  style as stylex.StyleXStyles;

/** What drives a container's reveal, with `useContainerReveal`'s names. */
export interface ContainerRevealOptions {
  /**
   * Milliseconds the pointer rests on the container before its content shows,
   * so a pointer that crosses a list leaves it quiet. None by default; focus
   * and touch never wait.
   */
  readonly hoverDelay?: number | undefined;
  /**
   * Holds the container as pointed at, such as a row whose menu is open, or
   * as at rest, such as during a drag. `inactive` still shows its content on
   * focus and on touch.
   */
  readonly forceState?: "active" | "inactive" | undefined;
}

/** How one element answers its container. */
export interface RevealedContentOptions {
  /**
   * Shows the content at rest and hides it on hover, for what the revealed
   * content replaces. Focus and touch leave it in sight.
   */
  readonly isRevealInverted?: boolean | undefined;
  /** Keeps the content's room while it is hidden, so nothing moves. */
  readonly isLayoutPreserved?: boolean | undefined;
  /**
   * Holds this element shown or hidden, whatever its container does. `hidden`
   * still shows while the focus is inside.
   */
  readonly forceVisibility?: "shown" | "hidden" | undefined;
}

/** The styles of an element whose hover or focus reveals its content. */
export const containerReveal = ({
  hoverDelay = 0,
  forceState,
}: ContainerRevealOptions = {}): stylex.StyleXStyles =>
  asXstyle([
    styles.container,
    hoverDelay > 0 && styles.hoverDelay(`${String(hoverDelay)}ms`),
    forceState === "inactive" && styles.stateInactive,
    forceState === "active" && styles.stateActive,
  ]);

/** The styles of the content that its container reveals, or hides. */
export const revealedContent = ({
  isRevealInverted = false,
  isLayoutPreserved = false,
  forceVisibility,
}: RevealedContentOptions = {}): stylex.StyleXStyles =>
  asXstyle([
    isRevealInverted
      ? styles.conceal
      : isLayoutPreserved
        ? styles.revealLayoutPreserved
        : styles.reveal,
    forceVisibility === "shown" && styles.contentShown,
    forceVisibility === "hidden" &&
      (isLayoutPreserved
        ? styles.contentHiddenLayoutPreserved
        : styles.contentHidden),
  ]);
