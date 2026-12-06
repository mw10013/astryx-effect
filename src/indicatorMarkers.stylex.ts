// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.19 `Indicator/indicator.markers.stylex.ts`: the row
 * whose hover and press a checkbox's or a radio's indicator reads. Astryx's
 * own export is its built class, which the port's `stylex.when.ancestor`
 * names by another hash, so the port compiles its own.
 */

import * as stylex from "@stylexjs/stylex";

export const indicatorScope: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
