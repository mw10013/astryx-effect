/**
 * Where a drag has moved its surface. `TrackPan` and `TrackSnapPoints` write
 * these two lengths on their element, and `dragStyles.moves` follows them on
 * it, or on an element inside, such as a canvas's content. Until they do, as in
 * server-rendered HTML, it follows the two that `dragStartStyle` gives.
 */

import * as stylex from "@stylexjs/stylex";

import type { Point } from "./gestureMath.ts";

const X = "--astryx-drag-x";
const Y = "--astryx-drag-y";

export const dragStyles = stylex.create({
  moves: {
    translate:
      "var(--astryx-drag-x, var(--astryx-drag-start-x, 0px)) var(--astryx-drag-y, var(--astryx-drag-start-y, 0px))",
  },
});

export const writeDragPosition = (node: HTMLElement, { x, y }: Point) => {
  node.style.setProperty(X, `${String(x)}px`);
  node.style.setProperty(Y, `${String(y)}px`);
};

export const dragStartStyle = ({ x, y }: Point) => ({
  "--astryx-drag-start-x": `${String(x)}px`,
  "--astryx-drag-start-y": `${String(y)}px`,
});
