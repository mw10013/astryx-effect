// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.35 `privateAttributes/focusOwner.stylex.ts`, which
 * it keeps private: the ring a wrapper draws only while its primary control
 * has keyboard focus. The control carries `FOCUS_OWNER`, empty, as a direct
 * child of the wrapper, or `"group"` on a cell that holds it one level down.
 * The kit draws a required checkbox or switch inside a `display: contents`
 * span, which draws no box, so a control in one counts as a direct child.
 *
 * `stretchedStyles`, which Astryx lacks, make a whole card its control's.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export const FOCUS_OWNER = "data-astryx-focus-owner";

/**
 * The kit's `display: contents` span. Its `style` reads `display:contents` in
 * server HTML and `display: contents;` where the browser drew it.
 */
const KIT_SPAN = '[style*="contents"]';

const OWNER_FOCUSED = `:has(> [data-astryx-focus-owner]:focus-visible, > ${KIT_SPAN} > [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible)`;

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = `:hover${ENABLED}`;
const PRESSED = `:active:has(> [data-astryx-focus-owner]:active, > ${KIT_SPAN} > [data-astryx-focus-owner]:active)`;
const REDUCED = "@media (prefers-reduced-motion: reduce)";

export const focusOwnerStyles = stylex.create({
  focusWithinOwner: {
    outlineWidth: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [OWNER_FOCUSED]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [OWNER_FOCUSED]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-offset"],
    },
  },
});

/**
 * The control lies over the whole card, behind the content, which lets the
 * pointer through to it, except for the controls in the content.
 */
export const stretchedStyles = stylex.create({
  card: {
    position: "relative",
    isolation: "isolate",
    pointerEvents: "none",
    // `:not([stylex-hack])` always matches, as in `AspectRatio.ts`.
    ":not([stylex-hack]) :is(a, button, input, select, textarea, summary, label, [tabindex], dialog, [popover])":
      { pointerEvents: "auto" },
  },
  control: {
    position: "absolute",
    inset: 0,
    zIndex: -1,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    outline: "none",
    cursor: "inherit",
  },
  // Copied from Astryx 0.7.35 `ClickableCard/ClickableCard.tsx` and
  // `SelectableCard/SelectableCard.tsx`, whose press fades with its own
  // keyframes on touch, where this one's color transitions.
  overlay: {
    "--_press-overlay": {
      default: "transparent",
      [ENABLED]: {
        default: null,
        '[data-astryx-press="on"]': colorVars["--color-overlay-pressed"],
        [PRESSED]: {
          default: colorVars["--color-overlay-pressed"],
          "@media (pointer: coarse)": "transparent",
        },
        "@media (hover: hover)": {
          default: null,
          [HOVER]: colorVars["--color-overlay-hover"],
          [PRESSED]: colorVars["--color-overlay-pressed"],
        },
      },
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      transitionProperty: {
        default: "background-color",
        [REDUCED]: "opacity",
      },
      transitionDuration: {
        default: durationVars["--duration-fast"],
        [REDUCED]: `min(${durationVars["--duration-exit"]}, 200ms)`,
      },
      transitionTimingFunction: {
        default: easeVars["--ease-standard"],
        [REDUCED]: easeVars["--ease-exit"],
      },
      backgroundColor: "var(--_press-overlay)",
    },
  },
});
