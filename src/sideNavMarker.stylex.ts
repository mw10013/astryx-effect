// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The marker on a `SideNav`'s root. Astryx hands the collapsed state to its
 * rows through React context; here the root carries `data-collapsed`, and
 * `SideNavHeading` and `SideNavSection` draw their rail look from it with
 * `stylex.when.ancestor`. `SideNavItem` keys on the root's tag instead, to
 * leave out the rows in a rail row's flyout.
 */

import * as stylex from "@stylexjs/stylex";

export const sideNavMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
