import { assert, describe, it } from "@effect/vitest";

import { mediaSideOf, paintOver } from "./mediaSide.ts";

const gray = (level: number, a = 1) => ({ r: level, g: level, b: level, a });
const on = {
  ambient: gray(10),
  onDark: gray(255),
  onLight: gray(0),
};

describe("mediaSideOf", () => {
  it("keeps the page's colors where its text already reads", () => {
    assert.strictEqual(mediaSideOf({ ...on, surface: gray(240) }), "off");
  });

  it("takes the side whose text reads best", () => {
    assert.strictEqual(mediaSideOf({ ...on, surface: gray(20) }), "dark");
    assert.strictEqual(
      mediaSideOf({ ...on, ambient: gray(250), surface: gray(230) }),
      "light",
    );
    assert.strictEqual(
      mediaSideOf({ ...on, ambient: null, surface: gray(240) }),
      "light",
    );
  });
});

describe("paintOver", () => {
  it("mixes a translucent layer into the one under it", () => {
    assert.deepStrictEqual(paintOver(gray(0, 0.5), gray(200)), gray(100));
  });
});
