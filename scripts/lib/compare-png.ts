import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import sharp from "sharp";

/**
 * How two screenshots differ: in size, by more than a pixel's rounding, or
 * by the pixels the other side's neighborhood doesn't explain (0 when alike).
 */
export type PngDiff =
  | { readonly kind: "size"; readonly a: string; readonly b: string }
  | { readonly kind: "pixels"; readonly differing: number };

export class PngReadError extends Schema.TaggedError<PngReadError>()(
  "PngReadError",
  { file: Schema.String, cause: Schema.Defect() },
) {
  override get message() {
    return `cannot read ${this.file}: ${String(this.cause)}`;
  }
}

interface Raw {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
}

const decode = (file: string, png: Buffer) =>
  Effect.tryPromise({
    try: async () => {
      const { data, info } = await sharp(png)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height } satisfies Raw;
    },
    catch: (cause) => new PngReadError({ file, cause }),
  });

/**
 * How far, in levels of 255, a channel may sit outside the other side's
 * neighborhood and still be explained. Chromium rounds a blended color by a
 * level between loads, and Linux's font rendering moves a text edge's
 * antialiasing by up to 6; no one sees 8, and a changed fill, border or
 * position moves far more.
 */
const LEVELS = 8;

/**
 * Whether `color` fits the 3×3 neighborhood of the pixel at `column`, `row`
 * in `image`: each channel lies within `LEVELS` of that neighborhood's range.
 * Drawn a fraction of a pixel apart, an edge or a glyph blends its
 * neighbors, so it stays inside their range; a fill, a border or a glyph that
 * isn't there, or one moved by two pixels, does not.
 */
const explains = (
  image: Raw,
  column: number,
  row: number,
  color: Uint8Array,
) => {
  const low = [255, 255, 255, 255];
  const high = [0, 0, 0, 0];
  const bottom = Math.min(image.height - 1, row + 1);
  const end = Math.min(image.width - 1, column + 1);
  for (let r = Math.max(0, row - 1); r <= bottom; r++) {
    for (let c = Math.max(0, column - 1); c <= end; c++) {
      const at = (r * image.width + c) * 4;
      for (let channel = 0; channel < 4; channel++) {
        const value = image.data[at + channel] ?? 0;
        low[channel] = Math.min(low[channel] ?? 255, value);
        high[channel] = Math.max(high[channel] ?? 0, value);
      }
    }
  }
  return low.every(
    (least, channel) =>
      (color[channel] ?? 0) >= least - LEVELS &&
      (color[channel] ?? 0) <= (high[channel] ?? 0) + LEVELS,
  );
};

const colorAt = (image: Raw, column: number, row: number) => {
  const at = (row * image.width + column) * 4;
  return image.data.subarray(at, at + 4);
};

/**
 * Compares two screenshots. Sizes a pixel apart, a box's height rounded
 * apart, compare on the area both cover; a pixel differs when either side's
 * neighborhood fails to explain the other's color there.
 */
export const comparePng = Effect.fn("ComparePng.comparePng")(function* (
  a: { readonly file: string; readonly png: Buffer },
  b: { readonly file: string; readonly png: Buffer },
): Effect.fn.Return<PngDiff, PngReadError> {
  if (a.png.equals(b.png))
    return { kind: "pixels", differing: 0 } satisfies PngDiff;
  const [left, right] = yield* Effect.all([
    decode(a.file, a.png),
    decode(b.file, b.png),
  ]);
  if (
    Math.abs(left.width - right.width) > 1 ||
    Math.abs(left.height - right.height) > 1
  )
    return {
      kind: "size",
      a: `${String(left.width)}x${String(left.height)}`,
      b: `${String(right.width)}x${String(right.height)}`,
    } satisfies PngDiff;
  const width = Math.min(left.width, right.width);
  const height = Math.min(left.height, right.height);
  let differing = 0;
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      if (
        !explains(right, column, row, colorAt(left, column, row)) ||
        !explains(left, column, row, colorAt(right, column, row))
      )
        differing++;
    }
  }
  return { kind: "pixels", differing } satisfies PngDiff;
});

/** `size 10x10 vs 10x12`, or `3 differing pixels`. */
export const describeDiff = (diff: PngDiff) =>
  diff.kind === "size"
    ? `size ${diff.a} vs ${diff.b}`
    : `${String(diff.differing)} differing pixels`;

export const differs = (diff: PngDiff) =>
  diff.kind === "size" || diff.differing > 0;
