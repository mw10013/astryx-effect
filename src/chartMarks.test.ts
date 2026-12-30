import { assert, describe, it } from "@effect/vitest";
import * as Schema from "effect/Schema";

import { Mark } from "./chartMarks.ts";

const isMark = Schema.is(Mark);

describe("chartMarks", () => {
  it("accepts row colors only on SVG bars and dots", () => {
    const options = { key: "sales", color: ["red", "green"] };
    for (const _tag of ["bar", "dot"])
      assert.isTrue(isMark({ _tag, ...options }));
    for (const _tag of ["line", "area", "dotGL", "dotGLInteractive"])
      assert.isFalse(isMark({ _tag, ...options }));
  });

  it("takes a reference line on one axis, never both", () => {
    assert.isTrue(isMark({ _tag: "referenceLine", y: 10, y2: 20 }));
    assert.isTrue(isMark({ _tag: "referenceLine", x: "Mar", x2: 4 }));
    assert.isFalse(isMark({ _tag: "referenceLine", y: 10, x: "Mar" }));
    assert.isFalse(isMark({ _tag: "referenceLine", y: 10, x2: 4 }));
    assert.isFalse(isMark({ _tag: "referenceLine", label: "None" }));
  });

  it("takes a band's own color or the line it follows, never both", () => {
    const bounds = { _tag: "band", upper: "hi", lower: "lo" } as const;
    assert.isTrue(isMark({ ...bounds, color: "red" }));
    assert.isTrue(isMark({ ...bounds, series: "revenue" }));
    assert.isFalse(isMark({ ...bounds, color: "red", series: "revenue" }));
  });
});
