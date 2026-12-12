import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import sharp from "sharp";
import { expect } from "vite-plus/test";

import { comparePng, differs } from "#scripts/lib/compare-png.ts";

const BACKGROUND = 27;
const INK = 200;

/**
 * A gray PNG `width` × `height` of `BACKGROUND`, with `ink` drawn at each
 * pixel `paint` returns a level for.
 */
const png = (
  width: number,
  height: number,
  paint: (x: number, y: number) => number | undefined = () => undefined,
) => {
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = paint(x, y) ?? BACKGROUND;
      data.set([level, level, level, 255], (y * width + x) * 4);
    }
  }
  return Effect.promise(() =>
    sharp(data, { raw: { width, height, channels: 4 } })
      .png()
      .toBuffer(),
  );
};

const compare = Effect.fnUntraced(function* (
  a: Effect.Effect<Buffer>,
  b: Effect.Effect<Buffer>,
) {
  return yield* comparePng(
    { file: "a.png", png: yield* a },
    { file: "b.png", png: yield* b },
  );
});

/** A 1px vertical line, as a border or a glyph's stem draws, at column `at`. */
const line =
  (at: number, level = INK) =>
  (x: number) =>
    x === at ? level : undefined;

it.effect("the same pixels match", () =>
  Effect.gen(function* () {
    expect(yield* compare(png(8, 8, line(3)), png(8, 8, line(3)))).toEqual({
      kind: "pixels",
      differing: 0,
    });
  }),
);

it.effect("a fill eight levels apart is rendering noise, and matches", () =>
  Effect.gen(function* () {
    expect(
      differs(
        yield* compare(
          png(8, 8),
          png(8, 8, () => BACKGROUND + 8),
        ),
      ),
    ).toBe(false);
  }),
);

it.effect("a fill nine levels apart differs everywhere", () =>
  Effect.gen(function* () {
    expect(
      yield* compare(
        png(8, 8),
        png(8, 8, () => BACKGROUND + 9),
      ),
    ).toEqual({
      kind: "pixels",
      differing: 64,
    });
  }),
);

it.effect("an anti-aliased edge pixel between its neighbors matches", () =>
  Effect.gen(function* () {
    const crisp = (x: number) => (x >= 4 ? INK : undefined);
    const blended = (x: number) => (x === 4 ? 120 : crisp(x));
    expect(differs(yield* compare(png(8, 8, crisp), png(8, 8, blended)))).toBe(
      false,
    );
  }),
);

it.effect("a line a pixel over matches, two pixels over differs", () =>
  Effect.gen(function* () {
    expect(
      differs(yield* compare(png(8, 8, line(3)), png(8, 8, line(4)))),
    ).toBe(false);
    expect(
      differs(yield* compare(png(8, 8, line(3)), png(8, 8, line(5)))),
    ).toBe(true);
  }),
);

it.effect("a line in another color differs", () =>
  Effect.gen(function* () {
    expect(
      differs(yield* compare(png(8, 8, line(3)), png(8, 8, line(3, INK - 40)))),
    ).toBe(true);
  }),
);

it.effect("a missing dot differs", () =>
  Effect.gen(function* () {
    const dot = (x: number, y: number) =>
      x === 3 && y === 3 ? INK : undefined;
    expect(yield* compare(png(8, 8, dot), png(8, 8))).toEqual({
      kind: "pixels",
      differing: 1,
    });
  }),
);

it.effect("sizes a pixel apart compare where both draw, two apart differ", () =>
  Effect.gen(function* () {
    expect(yield* compare(png(8, 8), png(9, 8))).toEqual({
      kind: "pixels",
      differing: 0,
    });
    expect(yield* compare(png(8, 8), png(10, 8))).toEqual({
      kind: "size",
      a: "8x8",
      b: "10x8",
    });
  }),
);
