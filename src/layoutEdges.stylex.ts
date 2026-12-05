// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.19 `Layout/layoutEdges.stylex.ts`, which it keeps
 * private: the markers on a layout's header and footer, so the content
 * beside one without a divider drops its padding on that side.
 */

import * as stylex from "@stylexjs/stylex";

export const layoutHeaderMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
export const layoutFooterMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
