import { assert, describe, it } from "@effect/vitest";

import { TRANSPARENT } from "#scripts/lib/parity-facts/color.ts";
import type { Difference } from "#scripts/lib/parity-facts/compare.ts";
import type { Painted, Text } from "#scripts/lib/parity-facts/facts.ts";
import { rectOf } from "#scripts/lib/parity-facts/geometry.ts";
import { explain, type Patch } from "#scripts/lib/parity-facts/patches.ts";

/** One 200×20 text at 0,0, on a page that draws nothing else. */
const painted = (decoration?: Text["decoration"]): Painted => {
  const rect = rectOf(0, 0, 200, 20);
  const text: Text = {
    kind: "text",
    rect,
    clipped: rect,
    name: "text",
    order: 1,
    contrast: 1,
    text: "Save",
    hangs: false,
    fill: TRANSPARENT,
    size: 14,
    weight: "400",
    italic: false,
    decoration,
    cutBy: "",
  };
  return { facts: [text], colorAt: () => TRANSPARENT, unread: [] };
};

const UNDERLINED = painted({ line: "underline solid", color: TRANSPARENT });

const patch = (width: number, height: number): Patch => ({
  area: rectOf(10, 5, 10 + width, 5 + height),
  pixels: width * height,
});

const RING: Difference = {
  thing: "card",
  change: "outline",
  values: "1px #878787 0px out in Astryx, none in the port",
  where: "",
  area: [rectOf(300, 300, 340, 340)],
  rims: [{ rect: rectOf(300, 300, 340, 340), corner: 0 }],
};

const changes = ({
  side = painted(),
  differences = [],
  patches = [],
  isSameAlong = false,
}: {
  readonly side?: Painted;
  readonly differences?: readonly Difference[];
  readonly patches?: readonly Patch[];
  readonly isSameAlong?: boolean;
}) =>
  explain({
    astryx: side,
    port: side,
    differences,
    patches,
    matches: () => isSameAlong,
  }).differences.map(({ change }) => change);

describe("explain", () => {
  it("takes a patch up to 2px thick inside an agreed text as smoothing", () => {
    assert.deepStrictEqual(changes({ patches: [patch(40, 2)] }), []);
    assert.deepStrictEqual(changes({ patches: [patch(40, 3)] }), [
      "pictures differ",
    ]);
  });

  it("takes a flat patch in an underlined text as the underline", () => {
    assert.deepStrictEqual(
      changes({ side: UNDERLINED, patches: [patch(40, 1)] }),
      ["pictures differ"],
    );
    assert.deepStrictEqual(
      changes({ side: UNDERLINED, patches: [patch(1, 8)] }),
      [],
    );
  });

  it("drops a one-sided edge only when the pictures match along it", () => {
    assert.deepStrictEqual(
      changes({ differences: [RING], isSameAlong: true }),
      [],
    );
    assert.deepStrictEqual(changes({ differences: [RING] }), ["outline"]);
    assert.deepStrictEqual(
      changes({
        differences: [RING],
        patches: [patch(40, 8)],
        isSameAlong: true,
      }),
      ["outline", "pictures differ"],
    );
  });
});
