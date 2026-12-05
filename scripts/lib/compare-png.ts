import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import sharp from "sharp";

/** How two PNGs differ: in size, or in a count of pixels (0 when alike). */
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

const pixels = (file: string) =>
  Effect.tryPromise({
    try: () =>
      sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    catch: (cause) => new PngReadError({ file, cause }),
  });

/**
 * The most a channel may move and still count as the same pixel. Chromium's
 * anti-aliasing shifts a few edge pixels by one level between two loads of
 * the same page; a real style change moves far more than one level.
 */
const NOISE = 1;

/** Compares two PNGs pixel by pixel, each RGBA channel to within `NOISE`. */
export const comparePng = Effect.fn("ComparePng.comparePng")(function* (
  a: string,
  b: string,
): Effect.fn.Return<PngDiff, PngReadError> {
  const [left, right] = yield* Effect.all([pixels(a), pixels(b)], {
    concurrency: 2,
  });
  const sizeA = `${String(left.info.width)}x${String(left.info.height)}`;
  const sizeB = `${String(right.info.width)}x${String(right.info.height)}`;
  if (sizeA !== sizeB)
    return { kind: "size", a: sizeA, b: sizeB } satisfies PngDiff;
  let differing = 0;
  for (let i = 0; i < left.data.length; i += 4) {
    for (let channel = i; channel < i + 4; channel++) {
      if (
        Math.abs(left.data.readUInt8(channel) - right.data.readUInt8(channel)) >
        NOISE
      ) {
        differing++;
        break;
      }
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
