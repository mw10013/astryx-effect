/**
 * Places a popup where Astryx's anchored layer puts it. The kit places its
 * positioner by the positioner's `offsetWidth`, a whole pixel, and Astryx's
 * CSS by the layer's exact width, so a centered popup whose width has a
 * fraction lands up to half a pixel from Astryx's, and its text draws apart.
 * The positioner rounds its width up to an even pixel, which the kit then
 * measures exactly, and the popup sits inside it at the edge the kit lines
 * up with the trigger, so it lands where its own width would put it. Even,
 * so half of it is whole and the kit's rounding of a centered positioner's
 * `left` to a device pixel can't move it.
 * Its `display: grid` would beat the browser's `display: none` for a closed
 * popover or a `hidden` element, so a closed positioner keeps `none`.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Positioning from "effect/ui/kit/Positioning";

const styles = stylex.create({
  whole: {
    display: {
      default: "grid",
      ":is([popover]:not(:popover-open), [hidden])": "none",
    },
    width: "calc-size(fit-content, round(up, size, 2px))",
  },
  start: { justifyItems: "start" },
  center: { justifyItems: "center" },
  end: { justifyItems: "end" },
  left: { justifyItems: "left" },
  right: { justifyItems: "right" },
});

/** Beside the trigger, the popup sits at the positioner's edge facing it. */
const FACING = {
  left: "right",
  right: "left",
  "inline-start": "end",
  "inline-end": "start",
} as const;

/** The positioner's styles for the popup's resolved `side` and `align`. */
export const wholePixelPositioner = (
  side: Positioning.Side,
  align: Positioning.Align,
) => [
  styles.whole,
  styles[side === "top" || side === "bottom" ? align : FACING[side]],
];
