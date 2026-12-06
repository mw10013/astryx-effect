import * as Effect from "effect/Effect";
import sharp from "sharp";
import { expect, test } from "vite-plus/test";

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
  return sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
};

const compare = async (a: Promise<Buffer>, b: Promise<Buffer>) =>
  Effect.runPromise(
    comparePng(
      { file: "a.png", png: await a },
      { file: "b.png", png: await b },
    ),
  );

/** A 1px vertical line, as a border or a glyph's stem draws, at column `at`. */
const line =
  (at: number, level = INK) =>
  (x: number) =>
    x === at ? level : undefined;

test("the same pixels match", async () => {
  expect(await compare(png(8, 8, line(3)), png(8, 8, line(3)))).toEqual({
    kind: "pixels",
    differing: 0,
  });
});

test("a fill eight levels apart is rendering noise, and matches", async () => {
  expect(
    differs(
      await compare(
        png(8, 8),
        png(8, 8, () => BACKGROUND + 8),
      ),
    ),
  ).toBe(false);
});

test("a fill nine levels apart differs everywhere", async () => {
  expect(
    await compare(
      png(8, 8),
      png(8, 8, () => BACKGROUND + 9),
    ),
  ).toEqual({
    kind: "pixels",
    differing: 64,
  });
});

test("an anti-aliased edge pixel between its neighbors matches", async () => {
  const crisp = (x: number) => (x >= 4 ? INK : undefined);
  const blended = (x: number) => (x === 4 ? 120 : crisp(x));
  expect(differs(await compare(png(8, 8, crisp), png(8, 8, blended)))).toBe(
    false,
  );
});

test("a line a pixel over matches, two pixels over differs", async () => {
  expect(differs(await compare(png(8, 8, line(3)), png(8, 8, line(4))))).toBe(
    false,
  );
  expect(differs(await compare(png(8, 8, line(3)), png(8, 8, line(5))))).toBe(
    true,
  );
});

test("a line in another color differs", async () => {
  expect(
    differs(await compare(png(8, 8, line(3)), png(8, 8, line(3, INK - 40)))),
  ).toBe(true);
});

test("a missing dot differs", async () => {
  const dot = (x: number, y: number) => (x === 3 && y === 3 ? INK : undefined);
  expect(await compare(png(8, 8, dot), png(8, 8))).toEqual({
    kind: "pixels",
    differing: 1,
  });
});

test("sizes a pixel apart compare where both draw, two apart differ", async () => {
  expect(await compare(png(8, 8), png(9, 8))).toEqual({
    kind: "pixels",
    differing: 0,
  });
  expect(await compare(png(8, 8), png(10, 8))).toEqual({
    kind: "size",
    a: "8x8",
    b: "10x8",
  });
});
