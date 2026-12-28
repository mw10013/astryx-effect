// Copyright (c) Meta Platforms, Inc. and affiliates.

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import { type ElementOf, withStyleX } from "./internal.ts";
import type { MediaSide } from "./mediaSide.ts";

// Copied from Astryx 0.7.35 `theme/MediaThemeSurface.tsx`.
const styles = stylex.create({
  root: { display: "contents" },
  active: { color: colorVars["--color-text-primary"] },
});

/** The box that puts its children on one media side, with no measuring. */
export const mediaSurface = <M>(
  root: ElementOf<M, "div">,
  side: MediaSide,
  /** The side on a dark page, where it differs. */
  darkPageSide?: "dark" | "light",
) =>
  withStyleX(root, [styles.root, side !== "off" && styles.active])
    .attr("data-astryx-media", side === "off" ? undefined : side)
    .attr(
      "data-astryx-media-dark-page",
      side === "off" ? undefined : darkPageSide,
    );
