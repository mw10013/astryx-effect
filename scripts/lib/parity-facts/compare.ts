import { comparePair } from "./changes.ts";
/**
 * A failure is a difference you can put in one sentence: this thing is drawn on
 * one side only, or both sides draw it but its place, size, text, color,
 * border, corner, shadow, ring or icon shape differs by more than a set limit.
 * Where the check can't read a thing, such as a photo or a chart on a canvas, a
 * visible patch that differs is the failure.
 *
 * `compare` lists the differences between what the two sides draw; `patches.ts`
 * adds the one the pictures show and the facts don't explain.
 */
import { toHex } from "./color.ts";
import { at, type Change, looksAlike, type Move, tenth } from "./delta.ts";
import type { Fact, Painted, Text } from "./facts.ts";
import { encloses, type Rect } from "./geometry.ts";
import { LIMITS } from "./limits.ts";
import {
  costOf,
  pairByPlace,
  type Pairing,
  pairLines,
  pairUp,
} from "./pair.ts";

export type { Change } from "./delta.ts";

export interface Difference {
  /** `text "Clear"`, `button "Save changes"`, `drawing in icon path` */
  readonly thing: string;
  readonly change: Change;
  /** `10px in Astryx, 6px in the port`, or empty. */
  readonly values: string;
  /** Sizes, coordinates and counts, or empty. */
  readonly where: string;
  /** Where it shows on either page. */
  readonly area: readonly Rect[];
}

/** What an `expectedDiff` names: the difference, without its sizes. */
export const keyOf = ({ thing, change, values }: Difference) =>
  `${thing}: ${change}${values === "" ? "" : `, ${values}`}`;

export const messageOf = (difference: Difference) =>
  `${keyOf(difference)}${difference.where === "" ? "" : `, ${difference.where}`}`;

const quoted = (text: string) => `"${text.slice(0, 40)}"`;

/** Names a fact, for a message and a key. */
export const nameOf = (fact: Fact, { facts }: Painted) => {
  if (fact.kind === "text") return `text ${quoted(fact.text)}`;
  if (fact.kind === "drawing") return `drawing in ${fact.name}`;
  if (fact.kind === "line") return `line of ${fact.name}`;
  const inside = facts.find(
    (other): other is Text =>
      other.kind === "text" && encloses(fact.clipped, other.clipped, 1),
  );
  return inside === undefined
    ? fact.name
    : `${fact.name} ${quoted(inside.text)}`;
};

interface Sides {
  readonly astryx: Painted;
  readonly port: Painted;
}

type Side = keyof Sides;

interface Moved extends Move {
  readonly thing: string;
  readonly order: number;
  readonly area: readonly Rect[];
}

const direction = ({ dx, dy }: Move) =>
  [
    Math.abs(dx) > 0.3
      ? `${tenth(Math.abs(dx))}px ${dx > 0 ? "right" : "left"}`
      : "",
    Math.abs(dy) > 0.3
      ? `${tenth(Math.abs(dy))}px ${dy > 0 ? "lower" : "higher"}`
      : "",
  ]
    .filter(Boolean)
    .join(" and ");

/** Things that moved by the same amount are one difference. */
const moveDifferences = (moved: readonly Moved[]): readonly Difference[] => {
  const groups: [Moved, ...Moved[]][] = [];
  for (const one of moved.toSorted((a, b) => a.order - b.order)) {
    const group = groups.find(
      ([first]) =>
        Math.abs(first.dx - one.dx) <= LIMITS.place &&
        Math.abs(first.dy - one.dy) <= LIMITS.place,
    );
    if (group === undefined) groups.push([one]);
    else group.push(one);
  }
  return groups.map((group) => {
    const [first] = group;
    const many = group.length > 1;
    const count = many ? `${String(group.length)} things` : "";
    const way = direction(first);
    return {
      thing: many ? `${first.thing} and more` : first.thing,
      change: "place",
      values: "",
      where: [count, way === "" ? "" : `${way} in the port`]
        .filter(Boolean)
        .join(", "),
      area: group.flatMap((one) => one.area),
    };
  });
};

/** Does a fact one side alone draws show against the other's page? */
const isSeen = (sides: Sides, fact: Fact) => {
  if (fact.contrast <= LIMITS.color) return false;
  const isPlain =
    (fact.kind === "box" &&
      fact.outline === undefined &&
      fact.shadow.length === 0 &&
      fact.image === "") ||
    fact.kind === "line";
  return !(isPlain && looksAlike(sides.astryx, sides.port, fact.clipped));
};

/**
 * What one side alone draws. Everything it alone draws inside a box it alone
 * draws goes under the outermost such box.
 */
const aloneDifferences = (
  sides: Sides,
  side: Side,
  facts: readonly Fact[],
): readonly Difference[] => {
  const painted = sides[side];
  const boxes = facts.filter((fact) => fact.kind === "box");
  /** Of two boxes with one outline, the first painted holds the other. */
  const holds = (box: Fact, fact: Fact) =>
    box !== fact &&
    encloses(box.clipped, fact.clipped, LIMITS.place) &&
    (fact.kind !== "box" ||
      !encloses(fact.clipped, box.clipped, LIMITS.place) ||
      box.order < fact.order);
  const outermost = boxes.filter(
    (box) => !boxes.some((other) => holds(other, box)),
  );
  const under = new Map<Fact, Fact[]>();
  const shown: Fact[] = [];
  for (const fact of facts) {
    const box = outermost.find((other) => holds(other, fact));
    if (box === undefined) shown.push(fact);
    else under.set(box, [...(under.get(box) ?? []), fact]);
  }
  return shown.map((fact) => {
    const held = under.get(fact) ?? [];
    const color = "fill" in fact ? fact.fill : undefined;
    const count =
      held.length === 0
        ? ""
        : `and ${String(held.length)} thing${held.length === 1 ? "" : "s"} in it`;
    return {
      thing: nameOf(fact, painted),
      change:
        side === "astryx" ? "only Astryx draws it" : "only the port draws it",
      values: "",
      where: [at(fact.clipped), color === undefined ? "" : toHex(color), count]
        .filter(Boolean)
        .join(", "),
      area: [fact, ...held].map((one) => one.clipped),
    };
  });
};

/** Two differences with the same message are one, with both areas. */
const merged = (differences: readonly Difference[]): readonly Difference[] => {
  const found = new Map<string, Difference>();
  for (const difference of differences) {
    const message = messageOf(difference);
    const known = found.get(message);
    found.set(
      message,
      known === undefined
        ? difference
        : { ...known, area: [...known.area, ...difference.area] },
    );
  }
  return [...found.values()];
};

const KINDS = ["text", "box", "line", "drawing", "picture"] as const;

const isText = (fact: Fact) => fact.kind === "text";

/**
 * Pairs the texts: the same words first, then one line cut into runs another
 * way, then what is left by where it stands, whose words differ.
 */
const pairTexts = ({ astryx, port }: Sides) => {
  const mine = astryx.facts.filter(isText);
  const theirs = port.facts.filter(isText);
  const lines = pairLines(pairUp<Text>(mine, theirs, costOf));
  const placed = pairByPlace(lines.astryx, lines.port);
  return { ...placed, pairs: lines.pairs, reworded: placed.pairs };
};

export const compare = (astryx: Painted, port: Painted) => {
  const sides = { astryx, port };
  const differences: Difference[] = [];
  const moved: Moved[] = [];
  const alone: { astryx: Fact[]; port: Fact[] } = { astryx: [], port: [] };
  let compared = 0;

  for (const kind of KINDS) {
    const ofKind = ({ facts }: Painted): readonly Fact[] =>
      facts.filter((fact) => fact.kind === kind);
    let pairing: Pairing<Fact>;
    if (kind === "text") {
      const texts = pairTexts(sides);
      for (const [a, b] of texts.reworded) {
        differences.push({
          thing: nameOf(a, astryx),
          change: "words",
          values: `"${b.text}" in the port`,
          where: `at ${tenth(a.rect.left)},${tenth(a.rect.top)}`,
          area: [a.clipped, b.clipped],
        });
      }
      compared += texts.reworded.length;
      pairing = texts;
    } else {
      pairing = pairUp(ofKind(astryx), ofKind(port), costOf);
    }
    for (const [a, b] of pairing.pairs) {
      compared += 1;
      const { deltas, move } = comparePair(sides, a, b);
      const thing = nameOf(a, astryx);
      const area = [a.clipped, b.clipped];
      differences.push(...deltas.map((one) => ({ ...one, thing, area })));
      if (move !== undefined) {
        moved.push({ ...move, thing, order: a.order, area });
      }
    }
    compared += pairing.astryx.length + pairing.port.length;
    alone.astryx.push(...pairing.astryx.filter((one) => isSeen(sides, one)));
    alone.port.push(...pairing.port.filter((one) => isSeen(sides, one)));
  }

  return {
    compared,
    differences: merged([
      ...differences,
      ...aloneDifferences(sides, "astryx", alone.astryx),
      ...aloneDifferences(sides, "port", alone.port),
      ...moveDifferences(moved),
    ]),
  };
};
