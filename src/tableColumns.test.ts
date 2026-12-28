import { pixel, proportional } from "@astryxdesign/core/Table/utils";
import { assert, describe, it } from "@effect/vitest";

import { layOutColumns } from "./tableColumns.ts";

describe("layOutColumns", () => {
  it("pins a column where the ones before it end, whatever their minimum", () => {
    const { places, minWidth } = layOutColumns(
      [
        { key: "name", width: proportional(3) },
        { key: "owner", width: proportional(1) },
        { key: "hours", width: pixel(100) },
        { key: "total", width: pixel(80) },
      ],
      { startKeys: ["owner"], endKeys: ["hours"] },
    );
    const free = Number(minWidth.replace("px", "")) - 180;
    assert.strictEqual(places.get("name")?.pin?.offset, "0px");
    assert.deepStrictEqual(places.get("owner")?.pin, {
      side: "start",
      offset: `${String((free * 3) / 4)}px`,
      isEdge: true,
    });
    assert.deepStrictEqual(places.get("hours")?.pin, {
      side: "end",
      offset: "80px",
      isEdge: true,
    });
  });
});
