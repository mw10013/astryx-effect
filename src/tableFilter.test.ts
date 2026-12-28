import { assert, describe, it } from "@effect/vitest";

import {
  createPowerSearchConfig,
  type PowerSearchConfig,
} from "./powerSearchConfig.ts";
import { filterTableData, toSearchFilters } from "./tableFilter.ts";

const { config } = createPowerSearchConfig([
  { key: "name", type: "string", label: "Name" },
  { key: "visits", type: "number", label: "Visits" },
  { key: "due", type: "date", label: "Due" },
]);

const ROWS = [
  { name: "Roof", visits: 2 },
  { name: "Gutter", visits: 3 },
];
const names = (rows: readonly { readonly name: string }[]) =>
  rows.map(({ name }) => name);

describe("toSearchFilters", () => {
  it("names a config field by its key or with an operator", () => {
    assert.deepStrictEqual(
      toSearchFilters(
        { title: "roof", visits: 2, due: "2026-03-09" },
        [
          { key: "title", filter: "name" },
          {
            key: "visits",
            filter: { field: "visits", operator: "greater_than" },
          },
          { key: "due", filter: "due" },
        ],
        config,
      ),
      [
        {
          field: "name",
          operator: "contains",
          value: { type: "string", value: "roof" },
        },
        {
          field: "visits",
          operator: "greater_than",
          value: { type: "float", value: 2 },
        },
        {
          field: "due",
          operator: "after",
          value: { type: "date_absolute", unixSeconds: 1_773_014_400 },
        },
      ],
    );
  });

  it("leaves out a value of another kind, an unknown field and an unread date", () => {
    const from = (searchConfig?: PowerSearchConfig) =>
      toSearchFilters(
        { name: 2, visits: "2", due: "soon", other: "x" },
        [
          { key: "name", filter: "name" },
          { key: "visits", filter: { type: "integer" } },
          { key: "due", filter: { type: "date_absolute" } },
          { key: "other", filter: "other" },
        ],
        searchConfig,
      );
    assert.deepStrictEqual(from(config), []);
    assert.deepStrictEqual(from(), []);
  });

  it("makes entities of an entity list's ids", () => {
    assert.deepStrictEqual(
      toSearchFilters({ owner: ["ann"] }, [
        { key: "owner", filter: { type: "entity_list" } },
      ]),
      [
        {
          field: "owner",
          operator: "is_any_of",
          value: { type: "entity_list", value: [{ id: "ann", label: "ann" }] },
        },
      ],
    );
  });
});

describe("filterTableData", () => {
  it("keeps the rows by a shared config's operator", () => {
    const kept = filterTableData(
      ROWS,
      { visits: 2 },
      [
        {
          key: "visits",
          filter: { field: "visits", operator: "greater_than" },
        },
      ],
      config,
    );
    assert.deepStrictEqual(names(kept), ["Gutter"]);
  });

  it("keeps every row without a filter", () => {
    assert.strictEqual(filterTableData(ROWS, {}, []), ROWS);
  });
});
