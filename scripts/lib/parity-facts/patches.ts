/**
 * The backstop for what the facts can't read: the two pictures are compared
 * with a rule that allows for smoothing, and a patch the facts don't explain
 * is a difference of its own.
 */
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import sharp from "sharp";

import { type Difference, nameOf } from "./compare.ts";
import { at } from "./delta.ts";
import type { Fact, Painted, Text } from "./facts.ts";
import {
  centerOf,
  contains,
  encloses,
  grow,
  heightOf,
  isWithin,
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

/** The image at a larger size, the new pixels in the color of its first. */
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

/**
 * Is `color`, at a pixel, outside what the 3×3 pixels around it on the other
 * page range over, by more than a flat color's slack and a share of the range?
 */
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

/** Which pixels differ, from either page. */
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

/** Differing pixels at most 2px apart are one patch. */
const NEAR = [-2, -1, 0, 1, 2] as const;

/** The patches of the mask's differing pixels, those too small left out. */
const patchesOf = (mask: Uint8Array, width: number) => {
  const height = mask.length / width;
  const patches: Patch[] = [];
  /** Takes a differing pixel into the patch `found`, once. */
  const take = (column: number, row: number, found: number[]) => {
    if (column < 0 || row < 0 || column >= width || row >= height) return;
    const pixel = row * width + column;
    if (mask[pixel] !== 1) return;
    mask[pixel] = 0;
    found.push(pixel);
  };
  for (const [start, differs] of mask.entries()) {
    // The mask empties as patches take their pixels, ahead of this walk.
    if (differs !== 1 || mask[start] !== 1) continue;
    const found = [start];
    mask[start] = 0;
    let area = rectOf(width, height, 0, 0);
    // `take` grows the list, which this walk then reaches.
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

export const findPatches = Effect.fn("Patches.findPatches")(function* (
  astryx: Buffer,
  port: Buffer,
): Effect.fn.Return<readonly Patch[], PngReadError> {
  if (astryx.equals(port)) return [];
  const [first, second] = yield* Effect.all([
    decode("the Astryx picture", astryx),
    decode("the port's picture", port),
  ]);
  const width = Math.max(first.width, second.width);
  const height = Math.max(first.height, second.height);
  const a = padded(first, width, height);
  const b = padded(second, width, height);
  if (a.data.equals(b.data)) return [];
  return patchesOf(differing(a, b), width);
});

/** A page that looks the same may write these another way. */
const WRITTEN_TWO_WAYS = new Set([
  "border",
  "border style",
  "outline",
  "shadow",
]);

/** The smallest fact of either side at a point, give or take 2px. */
const factAt = (astryx: Painted, port: Painted, rect: Rect) => {
  const middle = centerOf(rect);
  const size = ({ clipped }: Fact) => widthOf(clipped) * heightOf(clipped);
  return [astryx, port]
    .flatMap((side) => side.facts.map((fact) => ({ fact, side })))
    .filter(({ fact }) => contains(grow(fact.clipped, 2), middle))
    .toSorted((a, b) => size(a.fact) - size(b.fact))[0];
};

/**
 * The differences the facts and the pictures give together, and the pixels of
 * the patches nothing explains.
 */
export const explain = ({
  astryx,
  port,
  differences,
  patches,
}: {
  readonly astryx: Painted;
  readonly port: Painted;
  readonly differences: readonly Difference[];
  readonly patches: readonly Patch[];
}) => {
  const kept =
    patches.length === 0
      ? differences.filter(({ change }) => !WRITTEN_TWO_WAYS.has(change))
      : differences;
  const named = kept.flatMap(({ area }) => area);
  // The facts agree on these texts' words, size, weight, color and place.
  const agreed = astryx.facts.filter(
    (fact): fact is Text =>
      fact.kind === "text" && !named.includes(fact.clipped),
  );
  const isSmoothing = (patch: Rect) =>
    Math.min(widthOf(patch), heightOf(patch)) <= LIMITS.sliver &&
    agreed.some(
      ({ clipped, decoration }) =>
        // A flat patch on an underline is the underline itself.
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
