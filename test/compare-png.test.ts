import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import * as Effect from "effect/Effect";
import sharp from "sharp";
import { expect, test } from "vite-plus/test";

import { comparePng } from "#scripts/lib/compare-png.ts";

const dir = mkdtempSync(path.join(tmpdir(), "compare-png-"));

const png = async (name: string, red: number) => {
  const file = path.join(dir, `${name}.png`);
  await sharp({
    create: {
      width: 2,
      height: 2,
      channels: 4,
      background: { r: red, g: 40, b: 40, alpha: 1 },
    },
  })
    .png()
    .toFile(file);
  return file;
};

test("a one-level shift is anti-aliasing noise, not a difference", async () => {
  expect(
    await Effect.runPromise(comparePng(await png("a", 94), await png("b", 93))),
  ).toEqual({
    kind: "pixels",
    differing: 0,
  });
});

test("a two-level shift counts every pixel it touches", async () => {
  expect(
    await Effect.runPromise(comparePng(await png("c", 94), await png("d", 92))),
  ).toEqual({
    kind: "pixels",
    differing: 4,
  });
});
