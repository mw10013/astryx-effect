import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import sharp from "sharp";

import { type Difference, nameOf } from "./compare.ts";
import { at, type Rim } from "./delta.ts";
import type { Fact, Painted, Text } from "./facts.ts";
import {
  centerOf,
  contains,
  encloses,
  grow,
  heightOf,
  isWithin,
  type Point,
  type Rect,
  rectOf,
  widthOf,
} from "./geometry.ts";
import { LIMITS } from "./limits.ts";

export interface Patch {
  readonly area: Rect;
  readonly pixels: number;
}

export class PngReadError extends Schema.TaggedError<PngReadError>()(
  "PngReadError",
  { file: Schema.String, cause: Schema.Defect() },
) {
  override get message() {
    return `cannot read ${this.file}: ${String(this.cause)}`;
  }
}

interface Image {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
}

const decode = (file: string, png: Buffer) =>
  Effect.tryPromise({
    try: async (): Promise<Image> => {
      const { data, info } = await sharp(png)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height };
    },
    catch: (cause) => new PngReadError({ file, cause }),
  });

const padded = (image: Image, width: number, height: number): Image => {
  if (image.width === width && image.height === height) return image;
  const data = Buffer.alloc(width * height * 3);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const column = pixel % width;
    const row = Math.floor(pixel / width);
    const from =
      column < image.width && row < image.height
        ? row * image.width + column
        : 0;
    image.data.copy(data, pixel * 3, from * 3, from * 3 + 3);
  }
  return { data, width, height };
};

const isOff = (other: Image, column: number, row: number, color: Buffer) => {
  const { data, width, height } = other;
  for (let channel = 0; channel < 3; channel += 1) {
    let low = 255;
    let high = 0;
    const bottom = Math.min(height - 1, row + 1);
    const end = Math.min(width - 1, column + 1);
    for (let y = Math.max(0, row - 1); y <= bottom; y += 1) {
      for (let x = Math.max(0, column - 1); x <= end; x += 1) {
        const value = data[(y * width + x) * 3 + channel] ?? 0;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
    }
    const slack = LIMITS.patchLevels + LIMITS.patchRange * (high - low);
    const value = color[channel] ?? 0;
    if (value < low - slack || value > high + slack) return true;
  }
  return false;
};

const differing = (a: Image, b: Image) => {
  const { width, height } = a;
  const mask = new Uint8Array(width * height);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const mine = a.data.subarray(pixel * 3, pixel * 3 + 3);
    const theirs = b.data.subarray(pixel * 3, pixel * 3 + 3);
    if (mine.equals(theirs)) continue;
    const column = pixel % width;
    const row = Math.floor(pixel / width);
    if (isOff(b, column, row, mine) || isOff(a, column, row, theirs)) {
      mask[pixel] = 1;
    }
  }
  return mask;
};

const NEAR = [-2, -1, 0, 1, 2] as const;

const patchesOf = (mask: Uint8Array, width: number) => {
  const height = mask.length / width;
  const patches: Patch[] = [];
  const take = (column: number, row: number, found: number[]) => {
    if (column < 0 || row < 0 || column >= width || row >= height) return;
    const pixel = row * width + column;
    if (mask[pixel] !== 1) return;
    mask[pixel] = 0;
    found.push(pixel);
  };
  for (const [start, differs] of mask.entries()) {
    if (differs !== 1 || mask[start] !== 1) continue;
    const found = [start];
    mask[start] = 0;
    let area = rectOf(width, height, 0, 0);
    for (const pixel of found) {
      const column = pixel % width;
      const row = Math.floor(pixel / width);
      area = rectOf(
        Math.min(area.left, column),
        Math.min(area.top, row),
        Math.max(area.right, column + 1),
        Math.max(area.bottom, row + 1),
      );
      for (const dy of NEAR) {
        for (const dx of NEAR) take(column + dx, row + dy, found);
      }
    }
    if (found.length >= LIMITS.patchPixels) {
      patches.push({ area, pixels: found.length });
    }
  }
  return patches;
};

/** Both pictures as raw pixels on one size. */
const decodeBoth = Effect.fnUntraced(function* (astryx: Buffer, port: Buffer) {
  const [first, second] = yield* Effect.all([
    decode("the Astryx picture", astryx),
    decode("the port's picture", port),
  ]);
  const width = Math.max(first.width, second.width);
  const height = Math.max(first.height, second.height);
  return [padded(first, width, height), padded(second, width, height)] as const;
});

export const findPatches = Effect.fn("Patches.findPatches")(function* (
  astryx: Buffer,
  port: Buffer,
): Effect.fn.Return<readonly Patch[], PngReadError> {
  if (astryx.equals(port)) return [];
  const [a, b] = yield* decodeBoth(astryx, port);
  if (a.data.equals(b.data)) return [];
  return patchesOf(differing(a, b), a.width);
});

/** How far inside and outside a box's edges `matchesAlong` looks. */
const INSIDE = 4;
const OUTSIDE = 8;

/** Whether the point is near an edge of the box, away from its corners. */
const isAlong = ({ rect, corner }: Rim, point: Point) => {
  if (
    !contains(grow(rect, OUTSIDE), point) ||
    contains(grow(rect, -INSIDE), point)
  ) {
    return false;
  }
  const { x, y } = point;
  const reach = corner + 2;
  return (
    (x > rect.left + reach && x < rect.right - reach) ||
    (y > rect.top + reach && y < rect.bottom - reach)
  );
};

/**
 * Whether the two pictures show the same pixels along the edges of the boxes,
 * with no slack from the pixels around each. A box with no pixel to look at
 * doesn't match.
 */
export const matchesAlong = Effect.fn("Patches.matchesAlong")(function* (
  astryx: Buffer,
  port: Buffer,
  rims: readonly Rim[],
): Effect.fn.Return<boolean, PngReadError> {
  if (astryx.equals(port)) return true;
  const [a, b] = yield* decodeBoth(astryx, port);
  const looked = new Set<Rim>();
  for (let pixel = 0; pixel < a.width * a.height; pixel += 1) {
    const point = {
      x: (pixel % a.width) + 0.5,
      y: Math.floor(pixel / a.width) + 0.5,
    };
    const along = rims.filter((rim) => isAlong(rim, point));
    if (along.length === 0) continue;
    for (const rim of along) looked.add(rim);
    const isApart = [0, 1, 2].some(
      (channel) =>
        Math.abs(
          (a.data[pixel * 3 + channel] ?? 0) -
            (b.data[pixel * 3 + channel] ?? 0),
        ) > LIMITS.patchLevels,
    );
    if (isApart) return false;
  }
  return rims.every((rim) => looked.has(rim));
});

/**
 * `explain`'s `matches` for two pictures: which differences look the same along
 * their boxes' edges. A case with a patch drops none, so nothing is read then.
 */
export const matcherOf = Effect.fnUntraced(function* (
  astryx: Buffer,
  port: Buffer,
  differences: readonly Difference[],
  patches: readonly Patch[],
) {
  const matched = yield* Effect.filter(
    differences.flatMap(({ rims }) =>
      patches.length === 0 && rims !== undefined ? [rims] : [],
    ),
    (rims) => matchesAlong(astryx, port, rims),
  );
  return (rims: readonly Rim[]) => matched.includes(rims);
});

const factAt = (astryx: Painted, port: Painted, rect: Rect) => {
  const middle = centerOf(rect);
  const size = ({ clipped }: Fact) => widthOf(clipped) * heightOf(clipped);
  return [astryx, port]
    .flatMap((side) => side.facts.map((fact) => ({ fact, side })))
    .filter(({ fact }) => contains(grow(fact.clipped, 2), middle))
    .toSorted((a, b) => size(a.fact) - size(b.fact))[0];
};

export const explain = ({
  astryx,
  port,
  differences,
  patches,
  matches,
}: {
  readonly astryx: Painted;
  readonly port: Painted;
  readonly differences: readonly Difference[];
  readonly patches: readonly Patch[];
  /** Whether `matchesAlong` holds for a difference's `rims`. */
  readonly matches: (rims: readonly Rim[]) => boolean;
}) => {
  const kept =
    patches.length === 0
      ? differences.filter(({ rims }) => rims === undefined || !matches(rims))
      : differences;
  const named = kept.flatMap(({ area }) => area);
  const agreed = astryx.facts.filter(
    (fact): fact is Text =>
      fact.kind === "text" && !named.includes(fact.clipped),
  );
  const isSmoothing = (patch: Rect) =>
    Math.min(widthOf(patch), heightOf(patch)) <= LIMITS.sliver &&
    agreed.some(
      ({ clipped, decoration }) =>
        (decoration === undefined || heightOf(patch) >= widthOf(patch)) &&
        encloses(grow(clipped, 1), patch),
    );
  const left = patches
    .filter(
      ({ area }) =>
        !named.some((rect) => isWithin(area, rect, 4)) && !isSmoothing(area),
    )
    .toSorted((a, b) => b.pixels - a.pixels);
  const [largest] = left;
  if (largest === undefined) return { differences: kept, patchPixels: 0 };
  const patchPixels = left.reduce((sum, { pixels }) => sum + pixels, 0);
  const on = factAt(astryx, port, largest.area);
  const places = `${String(left.length)} place${left.length === 1 ? "" : "s"}`;
  const difference: Difference = {
    thing: on === undefined ? "background" : nameOf(on.fact, on.side),
    change: "pictures differ",
    values: "",
    where: `${String(patchPixels)} pixels in ${places}, the largest ${at(largest.area)}`,
    area: left.map(({ area }) => area),
  };
  return { differences: [...kept, difference], patchPixels };
};
