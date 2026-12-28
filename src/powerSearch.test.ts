import { assert, describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";

import {
  applyFilters,
  createPowerSearchConfig,
  type FilterValue,
  type OperatorValue,
  type PowerSearchConfig,
  type PowerSearchFilter,
} from "./powerSearchConfig.ts";
import { replayEdits } from "./powerSearchEdits.ts";
import {
  dateZone,
  filterTextOf,
  formatFilterValue,
  relativeDateOptions,
  unixSecondsOfWallClock,
  wallClockOf,
} from "./powerSearchFormat.ts";
import { suggestionsOf } from "./powerSearchSuggestions.ts";

const NOW = DateTime.makeUnsafe("2026-03-10T12:00:00Z");
const seconds = (iso: string) =>
  DateTime.toEpochMillis(DateTime.makeUnsafe(iso)) / 1000;

const { config } = createPowerSearchConfig(
  [
    { key: "title", type: "string", label: "Title" },
    { key: "pages", type: "number", label: "Pages" },
    { key: "out", type: "boolean", label: "Published" },
    { key: "date", type: "date", label: "Released" },
    {
      key: "genre",
      type: "enum",
      label: "Genre",
      enumValues: [
        { value: "fic", label: "Fiction" },
        { value: "sci", label: "Science fiction" },
      ],
    },
    { key: "tags", type: "string_list", label: "Tags" },
  ],
  "Books",
);

const books = [
  {
    title: "Dune",
    pages: 600,
    out: true,
    date: DateTime.makeUnsafe("2026-03-09T00:00:00Z"),
    genre: "sci",
    tags: ["sand", "worms"],
  },
  {
    title: "Emma",
    pages: 400,
    out: false,
    date: new Date("2025-01-01T00:00:00Z"),
    genre: "fic",
    tags: [],
  },
];

const kept = (field: string, operator: string, value: FilterValue) =>
  applyFilters([{ field, operator, value }], books, NOW).map(
    ({ title }) => title,
  );

describe("applyFilters", () => {
  it.each<[string, string, FilterValue, readonly string[]]>([
    ["title", "contains", { type: "string", value: "UN" }, ["Dune"]],
    ["title", "not_contains", { type: "string", value: "un" }, ["Emma"]],
    ["title", "starts_with", { type: "string", value: "em" }, ["Emma"]],
    ["title", "not_ends_with", { type: "string", value: "a" }, ["Dune"]],
    ["title", "is", { type: "string", value: "dune" }, ["Dune"]],
    ["pages", "equals", { type: "float", value: 400 }, ["Emma"]],
    [
      "pages",
      "greater_than_or_equal",
      { type: "integer", value: 600 },
      ["Dune"],
    ],
    ["pages", "contains", { type: "string", value: "4" }, []],
    ["out", "is_true", { type: "empty" }, ["Dune"]],
    ["out", "is_false", { type: "empty" }, ["Emma"]],
    [
      "date",
      "before",
      { type: "date_absolute", unixSeconds: seconds("2026-01-01") },
      ["Emma"],
    ],
    [
      "date",
      "between",
      {
        type: "date_range",
        value: {
          start: { type: "RELATIVE", backValue: 7, unit: "day" },
          end: { type: "NOW" },
        },
      },
      ["Dune"],
    ],
    ["genre", "is_not", { type: "enum", value: "fic" }, ["Dune"]],
    ["genre", "is_any_of", { type: "enum_list", value: ["fic"] }, ["Emma"]],
    ["tags", "is_any_of", { type: "string_list", value: ["sand"] }, ["Dune"]],
    ["tags", "is_none_of", { type: "string_list", value: ["sand"] }, ["Emma"]],
    ["genre", "own", { type: "custom", value: "{}" }, ["Dune", "Emma"]],
  ])("%s %s %o keeps %o", (field, operator, value, expected) => {
    assert.deepStrictEqual(kept(field, operator, value), expected);
  });

  it("keeps the rows that every filter keeps", () => {
    assert.deepStrictEqual(
      applyFilters(
        [
          { field: "out", operator: "is_true", value: { type: "empty" } },
          {
            field: "pages",
            operator: "less_than",
            value: { type: "float", value: 500 },
          },
        ],
        books,
      ),
      [],
    );
  });
});

const reads = (
  operatorValue: OperatorValue,
  value: FilterValue,
  options: { readonly timezoneID?: string; readonly maxLength?: number } = {},
) =>
  formatFilterValue(operatorValue, value, {
    maxLength: 40,
    now: Option.some(NOW),
    ...options,
  });

describe("formatFilterValue", () => {
  it("reads a day in the field's zone, and in UTC without one", () => {
    const value = {
      type: "date_absolute",
      unixSeconds: seconds("2026-03-10T02:00:00Z"),
    } as const;
    assert.strictEqual(reads({ type: "date_absolute" }, value), "Mar 10, 2026");
    assert.strictEqual(
      reads({ type: "date_absolute" }, value, {
        timezoneID: "America/New_York",
      }),
      "Mar 9, 2026",
    );
    assert.match(
      reads({ type: "date_absolute", isDateOnly: false }, value, {
        timezoneID: "America/New_York",
      }) ?? "",
      /^Mar 9, 2026, 10:00\sPM$/u,
    );
  });

  it("names a relative range's days once the present is known", () => {
    const value = {
      type: "date_range",
      value: {
        start: { type: "RELATIVE", backValue: 3, unit: "day" },
        end: { type: "NOW" },
      },
    } as const;
    assert.match(
      reads({ type: "date_range" }, value) ?? "",
      /^Mar 7\s–\s10, 2026$/u,
    );
    assert.strictEqual(
      formatFilterValue({ type: "date_range" }, value, {
        maxLength: 40,
        now: Option.none(),
      }),
      "date range",
    );
  });

  it("joins a short list, and counts a long one", () => {
    const value = { type: "string_list", value: ["a", "b", "c"] } as const;
    assert.strictEqual(reads({ type: "string_list" }, value), "a, b, c");
    assert.strictEqual(
      reads({ type: "string_list" }, value, { maxLength: 2 }),
      "3 items",
    );
  });

  it("reads the choices, the relative dates and the groups by name", () => {
    assert.strictEqual(
      reads(
        { type: "enum", values: [{ value: "o", label: "Open" }] },
        { type: "enum", value: "o" },
      ),
      "Open",
    );
    assert.strictEqual(
      reads(
        { type: "date_relative" },
        { type: "date_relative", value: "3d_ago" },
      ),
      "3 days ago",
    );
    assert.strictEqual(
      reads({ type: "nested" }, { type: "nested", value: [] }),
      "0 filters",
    );
    assert.strictEqual(reads({ type: "empty" }, { type: "empty" }), undefined);
  });

  it("cuts the value to what the field and operator leave", () => {
    const [title] = config.fields;
    assert.deepStrictEqual(
      filterTextOf(
        {
          field: "title",
          operator: "contains",
          value: { type: "string", value: "The left hand of darkness" },
        },
        title,
        title?.operators[0],
        { maxLength: 20, now: Option.none() },
      ),
      {
        label: "Title: contains",
        value: "The left h...",
        full: "Title: contains The left h...",
      },
    );
  });
});

describe("wall clock", () => {
  it("writes back the instant it reads, across a clock change", () => {
    const zone = dateZone("America/New_York", true);
    for (const iso of ["2026-03-08T05:00:00Z", "2026-07-01T04:00:00Z"]) {
      const { day, time } = wallClockOf(seconds(iso), zone);
      assert.strictEqual(time, "00:00");
      assert.strictEqual(unixSecondsOfWallClock(day, zone), seconds(iso));
    }
  });
});

describe("relativeDateOptions", () => {
  it("offers only the directions the operator takes", () => {
    const options = relativeDateOptions({
      type: "date_relative",
      isFutureAllowed: false,
    });
    assert.deepStrictEqual(options[0], { value: "1d_ago", label: "1 day ago" });
    assert.isTrue(options.every(({ label }) => label.endsWith("ago")));
  });
});

const offers = (
  query: string,
  from: PowerSearchConfig = config,
  { maxSearchResults = 10, maxOperatorMenuItems = 10 } = {},
) =>
  suggestionsOf(from, query, { maxSearchResults, maxOperatorMenuItems }).map(
    ({ label }) => label,
  );

describe("suggestionsOf", () => {
  it("lists every field before anything is typed, ungrouped first", () => {
    assert.deepStrictEqual(offers(""), [
      "Title",
      "Pages",
      "Published",
      "Released",
      "Genre",
      "Tags",
    ]);
    const [title, pages, ...rest] = config.fields;
    if (title === undefined || pages === undefined) throw new Error("no field");
    assert.deepStrictEqual(
      offers("", {
        name: "",
        fields: [{ ...title, group: "Text" }, pages, ...rest],
      }).at(-1),
      "Title",
    );
  });

  it("offers a named field, then its operators", () => {
    assert.deepStrictEqual(offers("genre"), [
      "Genre",
      "Genre is",
      "Genre is not",
      "Genre is any of",
      "Genre is none of",
    ]);
    assert.strictEqual(
      offers("title", config, {
        maxSearchResults: 3,
        maxOperatorMenuItems: 10,
      }).length,
      3,
    );
  });

  it("completes a filter from a field, an operator and a value", () => {
    assert.deepStrictEqual(offers("title contains Dune"), [
      'Title contains "Dune"',
    ]);
    assert.include(offers("title Dune"), 'Title starts with "Dune"');
    assert.deepStrictEqual(offers("genre is sci"), [
      "Genre is Science fiction",
    ]);
  });

  it("puts the content search first unless a field is named", () => {
    const searchable = { ...config, contentSearchFieldKey: "title" };
    const [first] = suggestionsOf(searchable, "dune", {
      maxSearchResults: 10,
      maxOperatorMenuItems: 10,
    });
    assert.deepInclude(first, {
      label: '"dune"',
      value: { type: "string", value: "dune" },
    });
    assert.strictEqual(offers("title", searchable)[0], "Title");
  });

  it("completes a value typed alone for the operators that ask for it", () => {
    const people = ["Ann", "Annie", "Anna", "Hannah", "Joanna"].map(
      (label) => ({
        id: label,
        label,
      }),
    );
    const alone: PowerSearchConfig = {
      name: "",
      fields: [
        {
          key: "owner",
          label: "Owner",
          operators: [
            {
              key: "is",
              label: "is",
              value: { type: "entity_list", searchSource: { items: people } },
              isValueOnlyMatchAllowed: true,
            },
          ],
        },
        {
          key: "genre",
          label: "Genre",
          operators: [
            {
              key: "is",
              label: "is",
              value: {
                type: "enum",
                values: [
                  { value: "s", label: "Science annals" },
                  { value: "a", label: "Annals" },
                  { value: "m", label: "Manna" },
                ],
              },
              isValueOnlyMatchAllowed: true,
            },
          ],
        },
      ],
    };
    assert.deepStrictEqual(offers("ann", alone), [
      "Genre is Annals",
      "Genre is Science annals",
      "Owner is Ann",
      "Owner is Annie",
      "Owner is Anna",
      "More Owner matching 'ann'",
    ]);
    assert.deepStrictEqual(offers("a", alone), []);
  });
});

describe("replayEdits", () => {
  const title = (value: string): PowerSearchFilter => ({
    field: "title",
    operator: "is",
    value: { type: "string", value },
  });
  const [a, b, c, z] = [title("a"), title("b"), title("c"), title("z")];

  it("makes each edit on what the one before it left", () => {
    assert.deepStrictEqual(
      replayEdits(
        [a, b],
        [
          { type: "edit", from: b, to: c },
          { type: "add", filter: z },
          { type: "remove", filters: [a, z] },
        ],
      ),
      [
        { filters: [a, c], changeType: "edit", index: 1 },
        { filters: [a, c, z], changeType: "add", index: 2 },
        { filters: [c], changeType: "remove", index: 0 },
      ],
    );
  });

  it("leaves out an edit of a filter the app has dropped, and removes one of two alike", () => {
    assert.deepStrictEqual(
      replayEdits(
        [z, a, a],
        [
          { type: "edit", from: b, to: c },
          { type: "remove", filters: [b] },
          { type: "remove", filters: [a] },
        ],
      ),
      [{ filters: [z, a], changeType: "remove", index: 1 }],
    );
  });
});
