// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.18 `Popover/surfaceEdge.stylex.ts`, which it keeps
 * private: a floating surface's forced-colors edge, a 1px `CanvasText`
 * outline that the keyboard focus ring replaces.
 */

import { focusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const RING_WIDTH = focusVars["--focus-outline-width"];
const RING_STYLE = focusVars["--focus-outline-style"];
const RING_COLOR = focusVars["--focus-outline-color"];
const RING_OFFSET = focusVars["--focus-outline-offset"];
const FORCED_COLORS = "@media (forced-colors: active)";

export const surfaceEdgeStyles = stylex.create({
  edgeWithFocusRing: {
    outlineWidth: {
      default: "0",
      ":focus-visible": RING_WIDTH,
      [FORCED_COLORS]: { default: "1px", ":focus-visible": RING_WIDTH },
    },
    outlineStyle: {
      default: "none",
      ":focus-visible": RING_STYLE,
      [FORCED_COLORS]: { default: "solid", ":focus-visible": RING_STYLE },
    },
    outlineColor: {
      default: null,
      ":focus-visible": RING_COLOR,
      [FORCED_COLORS]: { default: "CanvasText", ":focus-visible": RING_COLOR },
    },
    outlineOffset: {
      default: "0",
      ":focus-visible": RING_OFFSET,
      [FORCED_COLORS]: { default: "-1px", ":focus-visible": RING_OFFSET },
    },
  },
  edgeKeepingFocus: {
    outlineWidth: {
      default: null,
      [FORCED_COLORS]: { default: "1px", ":focus-visible": RING_WIDTH },
    },
    outlineStyle: {
      default: null,
      [FORCED_COLORS]: { default: "solid", ":focus-visible": RING_STYLE },
    },
    outlineColor: {
      default: null,
      [FORCED_COLORS]: { default: "CanvasText", ":focus-visible": RING_COLOR },
    },
    outlineOffset: {
      default: null,
      [FORCED_COLORS]: { default: "-1px", ":focus-visible": RING_OFFSET },
    },
  },
});
