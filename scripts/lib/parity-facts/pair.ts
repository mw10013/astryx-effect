/** Which fact of one side is which fact of the other. */
import { type Color, distance } from "./color.ts";
import type { Fact, Text } from "./facts.ts";
import { heightOf, type Rect, rectOf, widthOf } from "./geometry.ts";
import { LIMITS } from "./limits.ts";

export interface Pairing<A extends Fact> {
  readonly pairs: readonly (readonly [A, A])[];
  readonly astryx: readonly A[];
  readonly port: readonly A[];
}

/** How far apart two facts of one kind are; infinite when they can't be one. */
type Price<A> = (astryx: A, port: A) => number;

/** Pairs the cheapest first, each fact once. */
export const pairUp = <A extends Fact>(
  astryx: readonly A[],
  port: readonly A[],
  price: Price<A>,
): Pairing<A> => {
  const costs = astryx
    .flatMap((a) => port.map((b) => ({ cost: price(a, b), a, b })))
    .filter(({ cost }) => cost < Number.POSITIVE_INFINITY)
    .toSorted((x, y) => x.cost - y.cost);
  const used = new Set<A>();
  const pairs: [A, A][] = [];
  for (const { a, b } of costs) {
    if (used.has(a) || used.has(b)) continue;
    used.add(a).add(b);
    pairs.push([a, b]);
  }
  return {
    pairs,
    astryx: astryx.filter((fact) => !used.has(fact)),
    port: port.filter((fact) => !used.has(fact)),
  };
};

const edgesApart = (a: Rect, b: Rect) =>
  Math.abs(a.left - b.left) +
  Math.abs(a.top - b.top) +
  Math.abs(a.right - b.right) +
  Math.abs(a.bottom - b.bottom);

/** How far apart two painted colors are, at a cost that outweighs a few px. */
const paintApart = (a: Color | undefined, b: Color | undefined) => {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined || b === undefined) return 10;
  return distance(a, b) * 20;
};

export const costOf: Price<Fact> = (a, b) => {
  const apart = edgesApart(a.clipped, b.clipped);
  const size =
    widthOf(a.clipped) +
    heightOf(a.clipped) +
    widthOf(b.clipped) +
    heightOf(b.clipped);
  const tooFar = apart > Math.max(24, size * 0.25);
  const never = Number.POSITIVE_INFINITY;
  if (a.kind === "text" && b.kind === "text") {
    return a.text === b.text ? apart : never;
  }
  if (a.kind === "box" && b.kind === "box") {
    if (tooFar) return never;
    return (
      apart +
      distance(a.fill, b.fill) * 20 +
      Math.abs(a.radius[0] - b.radius[0])
    );
  }
  if (a.kind === "line" && b.kind === "line") {
    const isFlat = widthOf(a.rect) > heightOf(a.rect);
    return isFlat !== widthOf(b.rect) > heightOf(b.rect) || tooFar
      ? never
      : apart + distance(a.fill, b.fill) * 20;
  }
  if (a.kind === "drawing" && b.kind === "drawing") {
    return tooFar
      ? never
      : apart + paintApart(a.fill, b.fill) + paintApart(a.stroke, b.stroke);
  }
  if (a.kind === "picture" && b.kind === "picture") {
    return tooFar ? never : apart;
  }
  return never;
};

const lineOfText = (texts: readonly Text[], top: number) =>
  texts
    .filter((text) => Math.abs(text.rect.top - top) <= LIMITS.place)
    .toSorted((a, b) => a.rect.left - b.rect.left);

const letters = (texts: readonly Text[]) =>
  texts
    .map((text) => text.text)
    .join("")
    .replaceAll(/\s/gu, "");

const isOneStyle = (texts: readonly Text[]) => {
  const [first] = texts;
  return texts.every(
    (text) =>
      first !== undefined &&
      text.size === first.size &&
      text.weight === first.weight &&
      text.decoration?.line === first.decoration?.line &&
      String(text.decoration?.color) === String(first.decoration?.color) &&
      distance(text.fill, first.fill) < LIMITS.color,
  );
};

const joinedRun = (texts: readonly Text[]): Text | undefined => {
  const [first] = texts;
  const final = texts.at(-1);
  if (first === undefined || final === undefined) return undefined;
  return {
    ...first,
    text: texts.map((text) => text.text).join(" "),
    hangs: final.hangs,
    rect: rectOf(
      first.rect.left,
      first.rect.top,
      final.rect.right,
      first.rect.bottom,
    ),
    clipped: rectOf(
      first.clipped.left,
      first.clipped.top,
      final.clipped.right,
      first.clipped.bottom,
    ),
  };
};

/**
 * The same words on one line, cut into runs differently, are one run on each
 * side.
 */
export const pairLines = ({
  pairs,
  astryx,
  port,
}: Pairing<Text>): Pairing<Text> => {
  const found: (readonly [Text, Text])[] = [...pairs];
  let left = astryx;
  let right = port;
  for (const text of astryx) {
    const mine = lineOfText(left, text.rect.top);
    const theirs = lineOfText(right, text.rect.top);
    if (
      !mine.includes(text) ||
      theirs.length === 0 ||
      letters(mine) !== letters(theirs) ||
      !isOneStyle(mine) ||
      !isOneStyle(theirs)
    ) {
      continue;
    }
    const a = joinedRun(mine);
    const b = joinedRun(theirs);
    if (a === undefined || b === undefined) continue;
    found.push([a, b]);
    left = left.filter((other) => !mine.includes(other));
    right = right.filter((other) => !theirs.includes(other));
  }
  return { pairs: found, astryx: left, port: right };
};

/** Texts left over, paired where one stands in the other's place. */
export const pairByPlace = (astryx: readonly Text[], port: readonly Text[]) =>
  pairUp(astryx, port, (a, b) => {
    const apart =
      Math.abs(a.clipped.top - b.clipped.top) +
      Math.min(
        Math.abs(a.clipped.left - b.clipped.left),
        Math.abs(a.clipped.right - b.clipped.right),
      );
    return apart < 24 ? apart : Number.POSITIVE_INFINITY;
  });
