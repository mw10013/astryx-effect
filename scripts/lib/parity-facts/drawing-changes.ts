/** What differs between two drawings: paint, stroke, dashes and outline. */
import { type Color, distance } from "./color.ts";
import {
  at,
  both,
  colorDelta,
  type Delta,
  delta,
  hex,
  type PairResult,
  tenth,
} from "./delta.ts";
import type { Drawing, Gradient } from "./facts.ts";
import { centerOf, distanceToLine, type Point } from "./geometry.ts";
import { LIMITS } from "./limits.ts";

const gradientOf = (gradient: Gradient) =>
  gradient.stops.length === 0
    ? gradient.element
    : `${gradient.element}(${gradient.stops
        .map(
          (stop) =>
            `${hex(stop.color)} ${String(Number(stop.opacity.toFixed(2)))} ${tenth(stop.offset * 100)}%`,
        )
        .join(", ")})`;

const isSameGradient = (a: Gradient, b: Gradient) =>
  a.element === b.element &&
  a.stops.length === b.stops.length &&
  a.stops.every((stop, index) => {
    const other = b.stops[index];
    return (
      other !== undefined &&
      stop.offset === other.offset &&
      stop.opacity === other.opacity &&
      distance(stop.color, other.color) <= LIMITS.color
    );
  });

/** A drawing's fill or stroke, which a gradient or a flat color paints. */
const paintDeltas = (
  change: "fill" | "stroke",
  a: {
    readonly color: Color | undefined;
    readonly gradient?: Gradient | undefined;
  },
  b: {
    readonly color: Color | undefined;
    readonly gradient?: Gradient | undefined;
  },
): readonly Delta[] => {
  if (a.gradient === undefined && b.gradient === undefined) {
    return colorDelta(change, a.color, b.color);
  }
  if (
    a.gradient !== undefined &&
    b.gradient !== undefined &&
    isSameGradient(a.gradient, b.gradient)
  ) {
    return [];
  }
  const written = (side: typeof a) =>
    side.gradient === undefined ? hex(side.color) : gradientOf(side.gradient);
  return [delta(change, both(written(a), written(b)))];
};

/** `3px, 3px`, each length with its unit; `none` reads as no number. */
const dashLengths = (dashes: string) =>
  dashes.split(", ").map((length) =>
    // oxlint-disable-next-line unicorn/prefer-number-coercion -- "3px"
    Number.parseFloat(length),
  );

const dashesDiffer = (a: string, b: string) => {
  if (a === b) return false;
  const mine = dashLengths(a);
  const theirs = dashLengths(b);
  return (
    mine.length !== theirs.length ||
    !mine.every(
      (length, index) => Math.abs(length - (theirs[index] ?? 0)) < LIMITS.dash,
    )
  );
};

/** The farthest any point of `from` strays from the outlines of `to`. */
const strays = (
  from: readonly (readonly Point[])[],
  to: readonly (readonly Point[])[],
) => {
  let farthest = 0;
  for (const part of from) {
    for (const point of part) {
      let nearest = Number.POSITIVE_INFINITY;
      for (const line of to) {
        nearest = Math.min(nearest, distanceToLine(point, line));
      }
      farthest = Math.max(farthest, nearest);
    }
  }
  return farthest;
};

export const drawingResult = (a: Drawing, b: Drawing): PairResult => {
  const deltas: Delta[] = [
    ...paintDeltas(
      "fill",
      { color: a.fill, gradient: a.fillGradient },
      { color: b.fill, gradient: b.fillGradient },
    ),
    ...paintDeltas(
      "stroke",
      { color: a.stroke, gradient: a.strokeGradient },
      { color: b.stroke, gradient: b.strokeGradient },
    ),
  ];
  if (
    a.stroke !== undefined &&
    b.stroke !== undefined &&
    Math.abs(a.strokeWidth - b.strokeWidth) > LIMITS.stroke
  ) {
    deltas.push(
      delta(
        "stroke width",
        both(`${tenth(a.strokeWidth)}px`, `${tenth(b.strokeWidth)}px`),
      ),
    );
  }
  if (dashesDiffer(a.dashes, b.dashes)) {
    deltas.push(delta("dashes", both(a.dashes, b.dashes)));
  }
  const dx = centerOf(b.rect).x - centerOf(a.rect).x;
  const dy = centerOf(b.rect).y - centerOf(a.rect).y;
  const isMoved = Math.max(Math.abs(dx), Math.abs(dy)) > LIMITS.place;
  const back = b.parts.map((part) =>
    part.map(({ x, y }) => ({ x: x - dx, y: y - dy })),
  );
  const off = Math.max(strays(a.parts, back), strays(back, a.parts));
  if (off > LIMITS.place) {
    deltas.push(
      delta(
        "outline shape",
        "",
        `up to ${tenth(off)}px off Astryx's, ${both(at(a.rect), at(b.rect))}`,
      ),
    );
  }
  return { deltas, move: isMoved ? { dx, dy } : undefined };
};
