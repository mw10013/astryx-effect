import { assert, describe, it } from "@effect/vitest";

import { tableItems, type TableRow, tableRows } from "./tableRows.ts";

interface Task {
  readonly id: string;
  readonly team: string;
  readonly subtasks?: readonly Task[];
}

const data: readonly Task[] = [
  {
    id: "a",
    team: "web",
    subtasks: [
      { id: "a1", team: "web" },
      { id: "a2", team: "web" },
    ],
  },
  { id: "b", team: "api" },
  { id: "c", team: "web" },
];

const keyOf = (task: Task) => task.id;
const outline = (rows: readonly TableRow<Task>[]) =>
  rows.map((row) => `${"  ".repeat(row.level - 1)}${row.key}`);

describe("tableRows", () => {
  it("puts trees inside groups and a panel right under its row", () => {
    const rows = tableRows({
      data,
      keyOf,
      groups: { groupBy: (task) => task.team, collapsedGroups: [] },
      tree: { getChildren: (task) => task.subtasks, expandedKeys: ["a"] },
      panels: { expandedKeys: ["a", "a2"] },
    });
    assert.deepStrictEqual(outline(rows), [
      "group:web",
      "  item:a",
      "    panel:a",
      "    item:a1",
      "    item:a2",
      "      panel:a2",
      "  item:c",
      "group:api",
      "  item:b",
    ]);
  });

  it("places a row in its own sibling set, under its parent", () => {
    const rows = tableRows({
      data,
      keyOf,
      groups: { groupBy: (task) => task.team, collapsedGroups: ["api"] },
      tree: { getChildren: (task) => task.subtasks, expandedKeys: ["a"] },
    });
    const place = (key: string) => {
      const row = rows.find((candidate) => candidate.key === key);
      return row === undefined || row._tag === "Panel"
        ? undefined
        : [row.parentKey, row.posInSet, row.setSize, row.isExpanded];
    };
    assert.deepStrictEqual(place("item:a2"), ["item:a", 2, 2, undefined]);
    assert.deepStrictEqual(place("item:c"), ["group:web", 2, 2, undefined]);
    assert.deepStrictEqual(place("item:a"), ["group:web", 1, 2, true]);
    assert.deepStrictEqual(place("group:api"), [null, 2, 2, false]);
    assert.isUndefined(place("item:b"));
  });

  it("orders groups by groupOrder, then by first appearance", () => {
    const rows = tableRows({
      data,
      keyOf,
      groups: {
        groupBy: (task) => task.team,
        collapsedGroups: ["web", "api"],
        groupOrder: ["ops", "api"],
      },
    });
    assert.deepStrictEqual(outline(rows), ["group:api", "group:web"]);
  });

  it("leaves panels out of the stripes and the item count", () => {
    const rows = tableRows({
      data,
      keyOf,
      panels: { expandedKeys: ["a"] },
    });
    assert.deepStrictEqual(
      rows.flatMap((row) =>
        row._tag === "Item" ? [[row.key, row.index, row.parity]] : [],
      ),
      [
        ["item:a", 0, "odd"],
        ["item:b", 1, "even"],
        ["item:c", 2, "odd"],
      ],
    );
  });

  it("offers to open an item whose children are not loaded yet", () => {
    const rows = tableRows({
      data,
      keyOf,
      tree: {
        getChildren: (task) => task.subtasks,
        expandedKeys: [],
        getIsItemExpandable: (task) => task.id === "b",
      },
    });
    assert.deepStrictEqual(
      rows.map((row) => (row._tag === "Item" ? row.isExpanded : undefined)),
      [false, false, undefined],
    );
  });

  it("ends a tree that contains itself", () => {
    const subtasks: Task[] = [];
    const loop: Task = { id: "loop", team: "web", subtasks };
    subtasks.push(loop);
    const getChildren = (task: Task) => task.subtasks;
    const rows = tableRows({
      data: [loop],
      keyOf,
      tree: { getChildren, expandedKeys: ["loop"] },
    });
    assert.deepStrictEqual(outline(rows), ["item:loop"]);
    assert.strictEqual(tableItems([loop], getChildren).length, 1);
  });

  it("names a key that two rows share", () => {
    assert.throws(
      () =>
        tableRows({
          data: [
            { id: "a", team: "web" },
            { id: "a", team: "api" },
          ],
          keyOf,
        }),
      /two rows have the key "a"/u,
    );
  });
});
