/**
 * The height both hosts give a parity case's `AppShell`, so it fits its box
 * where Astryx's shell fills the viewport. The minimum height lifts `auto`'s.
 */
import * as stylex from "@stylexjs/stylex";

export const shellFrame = stylex.create({
  frame: { height: 320, minHeight: 0 },
});
