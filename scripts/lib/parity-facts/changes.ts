/** What differs between a fact of Astryx's side and its pair in the port's. */
import { boxDeltas } from "./box-changes.ts";
import { over } from "./color.ts";
import {
  at,
  both,
  colorDelta,
  type Delta,
  delta,
  looksAlike,
  type PairResult,
  type Sides,
  tenth,
} from "./delta.ts";
import { drawingResult } from "./drawing-changes.ts";
import type { Fact, Line, Picture, Text } from "./facts.ts";
import { heightOf, isNear, widthOf } from "./geometry.ts";
import { LIMITS } from "./limits.ts";

/** Where a pair stands apart: nothing, a change of size, or a move. */
const placeOf = (
  sides: Sides,
  a: Fact,
  b: Fact,
  isSized = true,
): PairResult => {
  const nothing: PairResult = { deltas: [], move: undefined };
  const from = a.clipped;
  const to = b.clipped;
  if (isNear(from, to, LIMITS.place)) return nothing;
  if (
    a.kind === "text" &&
    !isSized &&
    Math.abs(from.left - to.left) <= LIMITS.place &&
    Math.abs(from.top - to.top) <= LIMITS.place &&
    Math.abs(from.bottom - to.bottom) <= LIMITS.place
  ) {
    return nothing;
  }
  if (
    (a.kind === "box" || a.kind === "line") &&
    !isNear(from, to, 3) &&
    looksAlike(sides.astryx, sides.port, from) &&
    looksAlike(sides.astryx, sides.port, to)
  ) {
    return nothing;
  }
  if (
    isSized &&
    (Math.abs(widthOf(from) - widthOf(to)) > LIMITS.place ||
      Math.abs(heightOf(from) - heightOf(to)) > LIMITS.place)
  ) {
    return {
      deltas: [delta("size", "", both(at(from), at(to)))],
      move: undefined,
    };
  }
  return {
    deltas: [],
    move: { dx: to.left - from.left, dy: to.top - from.top },
  };
};

const textDeltas = (a: Text, b: Text): readonly Delta[] => {
  const deltas: Delta[] = [];
  if (Math.abs(a.size - b.size) > LIMITS.fontSize) {
    deltas.push(
      delta("font size", both(`${tenth(a.size)}px`, `${tenth(b.size)}px`)),
    );
  }
  if (a.weight !== b.weight) {
    deltas.push(delta("font weight", both(a.weight, b.weight)));
  }
  if (a.italic !== b.italic) {
    const slant = (isItalic: boolean) => (isItalic ? "italic" : "upright");
    deltas.push(delta("italic", both(slant(a.italic), slant(b.italic))));
  }
  const mine = a.decoration?.line ?? "none";
  const theirs = b.decoration?.line ?? "none";
  if (mine !== theirs) {
    deltas.push(delta("decoration", both(mine, theirs)));
  } else if (a.decoration !== undefined && b.decoration !== undefined) {
    deltas.push(
      ...colorDelta(
        "decoration color",
        over(a.decoration.color, a.fill),
        over(b.decoration.color, b.fill),
      ),
    );
  }
  deltas.push(...colorDelta("color", a.fill, b.fill));
  const isCut = (text: Text) => text.rect.right - text.clipped.right > 1;
  const cut = (text: Text) => {
    if (!isCut(text)) return "whole";
    return text.cutBy === "" ? "cut" : `cut (${text.cutBy})`;
  };
  if (
    (isCut(a) || isCut(b)) &&
    (isCut(a) !== isCut(b) ||
      (a.cutBy === "ellipsis") !== (b.cutBy === "ellipsis"))
  ) {
    deltas.push(delta("cut", both(cut(a), cut(b))));
  }
  return deltas;
};

const lineResult = (sides: Sides, a: Line, b: Line): PairResult => {
  const place = placeOf(sides, a, b);
  return {
    ...place,
    deltas: [...place.deltas, ...colorDelta("color", a.fill, b.fill)],
  };
};

const pictureResult = (sides: Sides, a: Picture, b: Picture): PairResult => {
  const place = placeOf(sides, a, b);
  return {
    ...place,
    deltas:
      a.source === b.source
        ? place.deltas
        : [...place.deltas, delta("image source", both(a.source, b.source))],
  };
};

/** Every difference within one pair, of facts of one kind. */
export const comparePair = (sides: Sides, a: Fact, b: Fact): PairResult => {
  if (a.kind === "text" && b.kind === "text") {
    const place = placeOf(
      sides,
      a,
      b,
      !a.hangs && !b.hangs && a.size === b.size,
    );
    return { ...place, deltas: [...textDeltas(a, b), ...place.deltas] };
  }
  if (a.kind === "box" && b.kind === "box") {
    const place = placeOf(sides, a, b);
    return { ...place, deltas: [...place.deltas, ...boxDeltas(sides, a, b)] };
  }
  if (a.kind === "line" && b.kind === "line") return lineResult(sides, a, b);
  if (a.kind === "drawing" && b.kind === "drawing") return drawingResult(a, b);
  if (a.kind === "picture" && b.kind === "picture") {
    return pictureResult(sides, a, b);
  }
  return { deltas: [], move: undefined };
};
