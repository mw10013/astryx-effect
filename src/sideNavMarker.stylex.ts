// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The marker on a `SideNav`'s root. Astryx hands the collapsed state to its
 * rows through React context; here the root carries `data-collapsed`, and
 * `SideNavItem`, `SideNavHeading` and `SideNavSection` draw their rail look
 * from it with `stylex.when.ancestor`.
 */

import * as stylex from "@stylexjs/stylex";

export const sideNavMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
