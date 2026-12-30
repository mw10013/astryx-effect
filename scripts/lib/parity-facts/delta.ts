import { type Color, distance, toHex } from "./color.ts";
import type { Painted } from "./facts.ts";
import {
  centerOf,
  heightOf,
  type Point,
  type Rect,
  sampleGrid,
  widthOf,
} from "./geometry.ts";
import { LIMITS } from "./limits.ts";

export type Change =
  | "only Astryx draws it"
  | "only the port draws it"
  | "place"
  | "size"
  | "words"
  | "cut"
  | "fill"
  | "color"
  | "border"
  | "border color"
  | "border style"
  | "corner radius"
  | "shadow"
  | "outline"
  | "outline color"
  | "font size"
  | "font weight"
  | "italic"
  | "decoration"
  | "decoration color"
  | "stroke"
  | "stroke width"
  | "dashes"
  | "outline shape"
  | "image source"
  | "pictures differ";

export interface Rim {
  readonly rect: Rect;
  readonly corner: number;
}

export interface Delta {
  readonly rims?: readonly Rim[];
  readonly change: Change;
  readonly values: string;
  readonly where: string;
}

export interface Move {
  readonly dx: number;
  readonly dy: number;
}

export interface PairResult {
  readonly deltas: readonly Delta[];
  readonly move: Move | undefined;
}

export const tenth = (value: number) => String(Number(value.toFixed(1)));

export const at = (rect: Rect) =>
  `${tenth(widthOf(rect))}×${tenth(heightOf(rect))} at ${tenth(rect.left)},${tenth(rect.top)}`;

export const both = (astryx: string, port: string) =>
  `${astryx} in Astryx, ${port} in the port`;

export const delta = (change: Change, values: string, where = ""): Delta => ({
  change,
  values,
  where,
});

export const hex = (color: Color | undefined) =>
  color === undefined ? "none" : toHex(color);

export const colorDelta = (
  change: Change,
  a: Color | undefined,
  b: Color | undefined,
): readonly Delta[] => {
  if (a === undefined && b === undefined) return [];
  const same =
    a !== undefined && b !== undefined && distance(a, b) <= LIMITS.color;
  return same ? [] : [delta(change, both(hex(a), hex(b)))];
};

export const looksAlike = (astryx: Painted, port: Painted, rect: Rect) => {
  const { x, y } = centerOf(rect);
  const around: readonly Point[] = [
    ...sampleGrid(rect),
    { x: rect.left + 0.5, y },
    { x: rect.right - 0.5, y },
    { x, y: rect.top + 0.5 },
    { x, y: rect.bottom - 0.5 },
    { x: rect.left - 0.5, y },
    { x: rect.right + 0.5, y },
    { x, y: rect.top - 0.5 },
    { x, y: rect.bottom + 0.5 },
    { x: rect.left - 1.5, y },
    { x: rect.right + 1.5, y },
    { x, y: rect.top - 1.5 },
    { x, y: rect.bottom + 1.5 },
  ];
  return around.every(
    (point) =>
      distance(astryx.colorAt(point), port.colorAt(point)) <= LIMITS.color,
  );
};

export interface Sides {
  readonly astryx: Painted;
  readonly port: Painted;
}
