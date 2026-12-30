import { assert, describe, it } from "@effect/vitest";

import {
  type Color,
  distance,
  over,
  parseColor,
  toHex,
} from "#scripts/lib/parity-facts/color.ts";

const read = (css: string) => {
  const color = parseColor(css);
  assert.isDefined(color, css);
  return color;
};

describe("parity color", () => {
  it("reads one color written four ways as one color", () => {
    const written = [
      "rgb(255, 0, 0)",
      "color(srgb 1 0 0)",
      "oklab(0.627955 0.224863 0.125846)",
      "oklch(0.627955 0.257683 29.2339)",
    ];
    for (const css of written) assert.strictEqual(toHex(read(css)), "#ff0000");
  });

  it("reads alpha, none and transparent", () => {
    assert.deepStrictEqual(read("rgba(0, 0, 0, 0.5)"), [0, 0, 0, 0.5]);
    assert.deepStrictEqual(read("color(srgb 0 0 0 / 0.25)"), [0, 0, 0, 0.25]);
    assert.deepStrictEqual(read("transparent"), [0, 0, 0, 0]);
    assert.deepStrictEqual(read("none"), [0, 0, 0, 0]);
    assert.deepStrictEqual(read("oklab(0 0 0 / none)"), [0, 0, 0, 0]);
  });

  it("gives up on a syntax it doesn't know, rather than guess", () => {
    for (const css of [
      "lab(50% 40 59)",
      "hsl(0 100% 50%)",
      "color(srgb-linear 1 0 0)",
      "color(display-p3 1 0 0)",
    ]) {
      assert.isUndefined(parseColor(css), css);
    }
  });

  it("measures how far apart two colors look", () => {
    const black = read("rgb(0, 0, 0)");
    const white = read("rgb(255, 255, 255)");
    assert.closeTo(distance(black, white), 1, 0.001);
    assert.strictEqual(distance(white, white), 0);
    assert.isBelow(
      distance(read("rgb(38, 38, 38)"), read("rgb(40, 40, 40)")),
      0.02,
    );
  });

  it("draws one color over another by its alpha", () => {
    const half: Color = [1, 1, 1, 0.5];
    assert.deepStrictEqual(over(half, [0, 0, 0, 1]), [0.5, 0.5, 0.5, 1]);
  });
});
