import { pixel, proportional } from "@astryxdesign/core/Table/utils";
import { assert, describe, it } from "@effect/vitest";

import { layOutColumns, mountedColumns } from "./tableColumns.ts";

describe("layOutColumns", () => {
  it("pins a column where the ones before it end, whatever their minimum", () => {
    const { places, minWidth } = layOutColumns(
      [
        { key: "name", width: proportional(3) },
        { key: "owner", width: proportional(1) },
        { key: "hours", width: pixel(100) },
        { key: "total", width: pixel(80) },
      ],
      { sticky: { startKeys: ["owner"], endKeys: ["hours"] } },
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

describe("mountedColumns", () => {
  const columns = {
    keys: ["site", "a", "b", "c", "d", "e", "f", "g", "total"],
    floors: [100, 50, 50, 50, 50, 50, 50, 50, 100],
    pinned: [1, 1],
  } as const;

  it("mounts the pinned columns, the ones between them and two beside", () => {
    assert.deepStrictEqual(
      mountedColumns(columns, { scrolled: 0, width: 250 }, null),
      [0, 1, 2, 3, 8],
    );
    assert.deepStrictEqual(
      mountedColumns(columns, { scrolled: 300, width: 250 }, null),
      [0, 5, 6, 7, 8],
    );
  });

  it("keeps the focused column", () => {
    assert.deepStrictEqual(
      mountedColumns(columns, { scrolled: 300, width: 250 }, "a"),
      [0, 1, 5, 6, 7, 8],
    );
  });

  it("mounts every column in a box as wide as the table", () => {
    assert.strictEqual(
      mountedColumns(columns, { scrolled: 0, width: 550 }, null).length,
      9,
    );
  });
});
