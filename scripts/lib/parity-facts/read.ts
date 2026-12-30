import { type Color, distance, over } from "./color.ts";
import type {
  Box,
  Drawing,
  Fact,
  Gradient,
  Line,
  Painted,
  Picture,
  Text,
} from "./facts.ts";
import {
  centerOf,
  grow,
  heightOf,
  insideRounded,
  isEmpty,
  isNear,
  type Point,
  type Radii,
  rectOf,
  sampleGrid,
  union,
  widthOf,
} from "./geometry.ts";
import {
  colorAt,
  coverage,
  paint,
  type Painting,
  type RawBox,
  type RawDrawing,
  type RawLine,
  type RawText,
} from "./paint.ts";
import type { Captured } from "./snapshot.ts";

const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/gu;

const last = <A>(items: readonly A[]) => items.at(-1);

const stands = (color: Color, under: Color) =>
  distance(over(color, under), under);

const groupBoxes = (boxes: readonly RawBox[]) => {
  const groups: [RawBox, ...RawBox[]][] = [];
  for (const box of boxes) {
    const group = groups.find(
      ([first]) =>
        isNear(first.clipped, box.clipped, 0.6) &&
        first.radius.every(
          (radius, corner) => Math.abs(radius - (box.radius[corner] ?? 0)) <= 1,
        ),
    );
    if (group === undefined) groups.push([box]);
    else group.push(box);
  }
  return groups;
};

const cornersOf = ({ clipped, radius, rounds }: RawBox): Radii => {
  const corners = [
    ["left", "top"],
    ["right", "top"],
    ["right", "bottom"],
    ["left", "bottom"],
  ] as const;
  const [topLeft, topRight, bottomRight, bottomLeft] = corners.map(
    ([x, y], corner) =>
      Math.max(
        radius[corner] ?? 0,
        ...rounds
          .filter(
            (round) =>
              Math.abs(round.rect[x] - clipped[x]) < 1.6 &&
              Math.abs(round.rect[y] - clipped[y]) < 1.6,
          )
          .map((round) => round.radius[corner] ?? 0),
      ),
  ) as [number, number, number, number];
  return [topLeft, topRight, bottomRight, bottomLeft];
};

/**
 * How far to grow a box before asking whether later layers cover it.
 * `sampleGrid` looks 1px inside the rect it gets, so a ring or shadow outside
 * the box is looked at 0.5px out, and one inside its edge 0.5px in: the middle
 * of a 1px ring. On the edge itself, a cover half a pixel wider on one side
 * would hide the box there alone.
 */
const rimOf = (group: readonly RawBox[]) => {
  const isOutside = group.some(
    ({ outline, shadow }) =>
      shadow.some(({ inset }) => !inset) ||
      (outline !== undefined && outline.width + outline.offset > 0),
  );
  if (isOutside) return 1.5;
  const isInside = group.some(
    ({ outline, shadow }) => outline !== undefined || shadow.length > 0,
  );
  return isInside ? 0.5 : 0;
};

const boxFact = (
  painting: Painting,
  group: readonly [RawBox, ...RawBox[]],
): Box | undefined => {
  const [first] = group;
  const lastOf = last(group) ?? first;
  if (
    coverage(painting, grow(first.clipped, rimOf(group)), lastOf.order) === 1
  ) {
    return undefined;
  }
  const middle = centerOf(first.clipped);
  const inside = sampleGrid(first.clipped).filter((point) =>
    insideRounded(first.rect, first.radius, point),
  );
  const samples = inside.length === 0 ? [middle] : inside;
  const distanceToMiddle = (point: Point) =>
    Math.hypot(point.x - middle.x, point.y - middle.y);
  const spot =
    samples.toSorted((a, b) => distanceToMiddle(a) - distanceToMiddle(b))[0] ??
    middle;
  const beneath = (point: Point) => colorAt(painting, point, first.order - 0.2);
  const through = (point: Point) =>
    colorAt(painting, point, lastOf.order + 0.35);
  const edge = { x: first.clipped.left - 0.5, y: middle.y };
  const fill = through(spot);
  const own = Math.max(
    ...samples.map((point) => distance(through(point), beneath(point))),
  );
  const border = group
    .flatMap((box) => (box.border === undefined ? [] : [box.border]))
    .at(-1);
  const shadow = group
    .flatMap((box) => box.shadow)
    .map((of) => ({
      shadow: { ...of, color: over(of.color, beneath(edge)) },
      strength: stands(of.color, beneath(edge)),
    }))
    .filter(({ strength }) => strength > 0.01);
  const ring = group
    .flatMap((box) => (box.outline === undefined ? [] : [box.outline]))
    .at(-1);
  const borderContrast =
    border === undefined
      ? 0
      : Math.max(
          distance(over(border.color, fill), fill),
          stands(border.color, beneath(edge)),
        );
  const image = group.map((box) => box.image).filter(Boolean);
  const contrast = Math.max(
    own,
    borderContrast,
    ring === undefined ? 0 : stands(ring.color, beneath(edge)),
    ...shadow.map(({ strength }) => strength),
    image.length > 0 ? 0.1 : 0,
  );
  if (contrast < 0.004) return undefined;
  const named = group.find((box) => /^[a-z-]+$/u.test(box.name)) ?? first;
  return {
    kind: "box",
    rect: first.rect,
    clipped: first.clipped,
    name: named.name,
    order: lastOf.order,
    contrast,
    radius: cornersOf(first),
    fill,
    image: image.join(" "),
    gradients: group.flatMap((box) => box.gradient ?? []),
    border:
      border === undefined || borderContrast < 0.004
        ? undefined
        : { ...border, color: over(border.color, fill) },
    shadow: shadow.map((of) => of.shadow),
    outline:
      ring === undefined
        ? undefined
        : { ...ring, color: over(ring.color, beneath(edge)) },
  };
};

const joinLines = (
  painting: Painting,
  lines: readonly RawLine[],
): readonly Line[] => {
  const drawn = lines
    .filter((line) => !isEmpty(line.clipped))
    .map((line): Line => {
      const back = colorAt(painting, centerOf(line.clipped), line.beneath);
      return {
        kind: "line",
        rect: line.clipped,
        clipped: line.clipped,
        name: line.name,
        order: line.order,
        style: line.style,
        fill: over(line.color, back),
        contrast: stands(line.color, back),
      };
    })
    .filter(
      (line) =>
        line.contrast > 0.004 &&
        coverage(painting, line.clipped, line.order) < 1,
    )
    .toSorted((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
  const close = (a: number, b: number) => Math.abs(a - b) < 0.3;
  const continues = (to: Line, line: Line) => {
    if (to.style !== line.style || distance(to.fill, line.fill) >= 0.01)
      return false;
    const flat = widthOf(line.rect) > heightOf(line.rect);
    const along =
      close(to.rect.top, line.rect.top) &&
      close(to.rect.bottom, line.rect.bottom) &&
      flat &&
      line.rect.left - to.rect.right < 0.6 &&
      to.rect.left - line.rect.right < 0.6;
    const down =
      close(to.rect.left, line.rect.left) &&
      close(to.rect.right, line.rect.right) &&
      heightOf(line.rect) > widthOf(line.rect) &&
      line.rect.top - to.rect.bottom < 0.6 &&
      to.rect.top - line.rect.bottom < 0.6;
    return along || down;
  };
  const joined: Line[] = [];
  for (const line of drawn) {
    const index = joined.findIndex((to) => continues(to, line));
    const to = joined[index];
    if (to === undefined) joined.push(line);
    else {
      const rect = union(to.rect, line.rect);
      joined[index] = { ...to, rect, clipped: rect };
    }
  }
  return joined;
};

const joinRuns = (
  painting: Painting,
  texts: readonly RawText[],
): readonly Text[] => {
  const runs: Text[] = [];
  const ordered = texts.toSorted(
    (a, b) =>
      a.order - b.order || a.rect.top - b.rect.top || a.rect.left - b.rect.left,
  );
  for (const raw of ordered) {
    if (isEmpty(raw.clipped)) continue;
    const back = colorAt(painting, centerOf(raw.clipped), raw.order);
    const fill = over(raw.color, back);
    const contrast = distance(fill, back);
    if (contrast < 0.01) continue;
    if (coverage(painting, raw.clipped, raw.order) === 1) continue;
    const { color: _, decoration, ...fields } = raw;
    const run: Text = {
      ...fields,
      decoration: decoration && {
        ...decoration,
        color: over(decoration.color, back),
      },
      kind: "text",
      fill,
      contrast,
    };
    const previous = runs.at(-1);
    const gap =
      previous === undefined ? 0 : run.rect.left - previous.rect.right;
    if (
      previous !== undefined &&
      Math.abs(previous.rect.top - run.rect.top) < 0.3 &&
      gap > -0.3 &&
      gap < run.size * 0.7 &&
      previous.size === run.size &&
      previous.weight === run.weight &&
      previous.italic === run.italic &&
      previous.decoration?.line === run.decoration?.line &&
      String(previous.decoration?.color) === String(run.decoration?.color) &&
      distance(previous.fill, run.fill) < 0.005
    ) {
      const space = gap > run.size * 0.15 ? " " : "";
      runs[runs.length - 1] = {
        ...previous,
        text: previous.text + space + run.text,
        hangs: run.hangs,
        rect: rectOf(
          previous.rect.left,
          previous.rect.top,
          run.rect.right,
          previous.rect.bottom,
        ),
        clipped: rectOf(
          previous.clipped.left,
          previous.clipped.top,
          run.clipped.right,
          previous.clipped.bottom,
        ),
        order: run.order,
      };
    } else {
      runs.push(run);
    }
  }
  return runs.map((run) => ({
    ...run,
    text: run.text.replaceAll(ZERO_WIDTH, "").trim().replaceAll(/\s+/gu, " "),
  }));
};

const sameColor = (a: Color | undefined, b: Color | undefined) =>
  a === undefined || b === undefined ? a === b : distance(a, b) < 0.005;

const sameGradient = (a: Gradient | undefined, b: Gradient | undefined) =>
  JSON.stringify(a) === JSON.stringify(b);

const isSmall = ({ rect }: Drawing) =>
  widthOf(rect) < 48 && heightOf(rect) < 48;

const joinDrawings = (
  painting: Painting,
  drawings: readonly RawDrawing[],
): readonly Drawing[] => {
  const joined: { drawing: Drawing; readonly svg: number }[] = [];
  for (const raw of drawings) {
    if (isEmpty(raw.clipped)) continue;
    const back = colorAt(painting, centerOf(raw.clipped), raw.order);
    const { svg, fillColor, strokeColor, ...fields } = raw;
    const fill = fillColor[3] > 0.004 ? over(fillColor, back) : undefined;
    const stroke = strokeColor[3] > 0.004 ? over(strokeColor, back) : undefined;
    const isGradient =
      raw.fillGradient !== undefined || raw.strokeGradient !== undefined;
    const contrast = Math.max(
      fill === undefined ? 0 : distance(fill, back),
      stroke === undefined ? 0 : distance(stroke, back),
      isGradient ? 0.1 : 0,
    );
    if (contrast < 0.01) continue;
    if (coverage(painting, raw.clipped, raw.order) === 1) continue;
    const drawing: Drawing = {
      ...fields,
      kind: "drawing",
      fill,
      stroke,
      contrast,
    };
    const to = joined.find(
      (other) =>
        other.svg === svg &&
        isSmall(other.drawing) &&
        isSmall(drawing) &&
        sameColor(other.drawing.fill, drawing.fill) &&
        sameColor(other.drawing.stroke, drawing.stroke) &&
        sameGradient(other.drawing.fillGradient, drawing.fillGradient) &&
        sameGradient(other.drawing.strokeGradient, drawing.strokeGradient) &&
        Math.abs(other.drawing.strokeWidth - drawing.strokeWidth) < 0.05 &&
        other.drawing.dashes === drawing.dashes,
    );
    if (to === undefined) joined.push({ drawing, svg });
    else {
      to.drawing = {
        ...to.drawing,
        rect: union(to.drawing.rect, drawing.rect),
        clipped: union(to.drawing.clipped, drawing.clipped),
        parts: [...to.drawing.parts, ...drawing.parts],
      };
    }
  }
  return joined.map(({ drawing }) => drawing);
};

export const read = (
  captured: Captured,
  options: { readonly viewportOnly: boolean },
): Painted => {
  const painting = paint(captured, options);
  const pictures = painting.pictures.map((picture): Picture => ({
    ...picture,
    kind: "picture",
    contrast: 1,
  }));
  const boxes = groupBoxes(painting.boxes).flatMap(
    (group) => boxFact(painting, group) ?? [],
  );
  const facts: readonly Fact[] = [
    ...pictures,
    ...boxes,
    ...joinLines(painting, painting.lines),
    ...joinRuns(painting, painting.texts),
    ...joinDrawings(painting, painting.drawings),
  ];
  return {
    facts,
    colorAt: (point) => colorAt(painting, point),
    unread: painting.unread,
  };
};
