// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.17 `TabList/tab.markers.stylex.ts`, which it keeps
 * private: the tab whose hover and press its hover layer reads.
 */

import * as stylex from "@stylexjs/stylex";

export const tabScope: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
