// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The marker on a `FormLayout`'s root. Astryx hands the direction to its
 * fields through React context; here the root carries `data-direction`, and
 * `TextField` draws the `horizontal-labels` look from it with
 * `stylex.when.ancestor`.
 */

import * as stylex from "@stylexjs/stylex";

export const formLayoutMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
