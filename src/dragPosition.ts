/**
 * Where a drag has moved its surface. `TrackPan` and `TrackSnapPoints` write
 * these two lengths on their element, and `dragStyles.moves` follows them on
 * it, or on an element inside, such as a canvas's content.
 */

import * as stylex from "@stylexjs/stylex";

import type { Point } from "./gestureMath.ts";

const X = "--astryx-drag-x";
const Y = "--astryx-drag-y";

export const dragStyles = stylex.create({
  moves: {
    translate: "var(--astryx-drag-x, 0px) var(--astryx-drag-y, 0px)",
  },
});

export const writeDragPosition = (node: HTMLElement, { x, y }: Point) => {
  node.style.setProperty(X, `${String(x)}px`);
  node.style.setProperty(Y, `${String(y)}px`);
};
