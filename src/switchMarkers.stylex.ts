// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.19 `Switch/switch.markers.stylex.ts`, which it keeps
 * private: the row whose hover and press the track and the thumb read.
 */

import * as stylex from "@stylexjs/stylex";

export const switchScope: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
