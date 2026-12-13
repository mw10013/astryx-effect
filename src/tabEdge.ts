// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.23 `Layout/edgeCompensation.internal.stylex.ts` and
 * `TabList/tabFocusRing.stylex.ts`, which it keeps private: where a
 * `TabList`'s `edge` puts its first and last tab, and the focus ring that a
 * tab draws inside itself.
 *
 * `edge` sets these variables on the `TabList`'s root, per logical side:
 * `--_tab-host-inset-*`, the container's inset the edge tabs move into;
 * `--_tab-list-inset-*`, the tabs' own inline inset; and `--_tab-reach-*`,
 * how far the strip reaches past the `TabList`'s box.
 */

import { focusVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const PAD_BACK_START =
  "max(var(--_tab-host-inset-start) - var(--_tab-list-inset-start), 0px)";
const PAD_BACK_END =
  "max(var(--_tab-host-inset-end) - var(--_tab-list-inset-end), 0px)";

const EDGE_STOP_START =
  "calc(min(var(--_tab-list-inset-start), var(--_tab-host-inset-start)) - min(var(--_tab-inset-inline-start), var(--_tab-host-inset-start)))";
const EDGE_STOP_END =
  "calc(min(var(--_tab-list-inset-end), var(--_tab-host-inset-end)) - min(var(--_tab-inset-inline-end), var(--_tab-host-inset-end)))";

const IN_TOOLBAR =
  ':is([role="toolbar"] *, .astryx-banner *):not(:is([role="toolbar"], .astryx-banner) :is(dialog, [popover]) *)';

// Copied from Astryx 0.7.23 `Layout/edgeCompensation.internal.stylex.ts`.
export const tabListEdge = stylex.create({
  root: {
    "--_tab-host-inset-start": "0px",
    "--_tab-host-inset-end": "0px",
    "--_tab-reach-start": "0px",
    "--_tab-reach-end": "0px",
    "--_tab-list-inset-start": spacingVars["--spacing-3"],
    "--_tab-list-inset-end": spacingVars["--spacing-3"],
  },
  bleed: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    maxWidth: "none",
    width:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
    "--_tab-host-inset-start": "var(--container-padding-inline-start, 0px)",
    "--_tab-host-inset-end": "var(--container-padding-inline-end, 0px)",
  },
  outsetStart: {
    "--_tab-host-inset-start": {
      default:
        "min(var(--_tab-list-inset-start), var(--container-padding-inline-start, 0px))",
      [IN_TOOLBAR]: "0px",
    },
    "--_tab-reach-start": "var(--_tab-host-inset-start)",
  },
  outsetEnd: {
    "--_tab-host-inset-end": {
      default:
        "min(var(--_tab-list-inset-end), var(--container-padding-inline-end, 0px))",
      [IN_TOOLBAR]: "0px",
    },
    "--_tab-reach-end": "var(--_tab-host-inset-end)",
  },
  strip: {
    paddingInlineStart: `calc(var(--_tab-strip-bleed, 0px) + ${PAD_BACK_START})`,
    paddingInlineEnd: `calc(var(--_tab-strip-bleed, 0px) + ${PAD_BACK_END})`,
    marginInlineStart:
      "calc(-1 * (var(--_tab-strip-bleed, 0px) + var(--_tab-reach-start)))",
    marginInlineEnd:
      "calc(-1 * (var(--_tab-strip-bleed, 0px) + var(--_tab-reach-end)))",
  },
});

// Copied from Astryx 0.7.23 `Layout/edgeCompensation.internal.stylex.ts`.
export const tabEdgeStop = stylex.create({
  stop: {
    marginInlineStart: { default: null, ":first-child": EDGE_STOP_START },
    marginInlineEnd: {
      default: null,
      ":nth-last-child(1 of [data-tab-value], [data-tab-menu])": EDGE_STOP_END,
    },
  },
});

// Copied from Astryx 0.7.23 `TabList/tabFocusRing.stylex.ts`.
export const tabFocusRing = stylex.create({
  inside: {
    outlineOffset: {
      default: "0",
      ":focus-visible": `calc(0px - ${focusVars["--focus-outline-width"]} - 2px)`,
    },
  },
});
