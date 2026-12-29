import { assert, describe, it } from "@effect/vitest";

import {
  movable,
  reordered,
  TransferListNews,
  transferNewsInEnglish,
  transferPanels,
} from "./transferMoves.ts";

const OPTIONS = [
  { value: "name", label: "Name", isTransferDisabled: true },
  { value: "email", label: "Email", group: "Contact" },
  { value: "status", label: "Status", description: "Active or away" },
  { value: "phone", label: "Phone", group: "Contact" },
  { value: "plan", label: "Plan", group: "Billing" },
];

const shown = (value: readonly string[], query = "") => {
  const { selected, available } = transferPanels(OPTIONS, value, query);
  return {
    selected: selected.map((option) => option.value),
    available: available.map(({ heading, options }) => [
      heading,
      ...options.map((option) => option.value),
    ]),
  };
};

describe("transferPanels", () => {
  it("keeps the value's order and puts ungrouped options first", () => {
    assert.deepStrictEqual(shown(["phone", "gone", "name"]), {
      selected: ["phone", "name"],
      available: [
        [undefined, "status"],
        ["Contact", "email"],
        ["Billing", "plan"],
      ],
    });
  });

  it("searches labels, descriptions and groups on both sides", () => {
    assert.deepStrictEqual(shown(["phone"], " CONTACT "), {
      selected: ["phone"],
      available: [["Contact", "email"]],
    });
    assert.deepStrictEqual(shown([], "away").available, [
      [undefined, "status"],
    ]);
    assert.deepStrictEqual(shown([], "zzz").available, []);
  });

  it("leaves out what the actions can't move", () => {
    const panels = transferPanels(OPTIONS, ["name", "email"], "");
    assert.deepStrictEqual(
      movable(panels, "selected").map(({ value }) => value),
      ["email"],
    );
  });
});

describe("reordered", () => {
  it("moves among the shown values around one with no option", () => {
    const value = ["a", "gone", "b", "c"];
    assert.deepStrictEqual(reordered(value, ["a", "b", "c"], 0, 2), [
      "b",
      "gone",
      "c",
      "a",
    ]);
  });
});

describe("transferNewsInEnglish", () => {
  it("counts one item and several", () => {
    assert.strictEqual(
      transferNewsInEnglish(
        TransferListNews.Added({ label: "Email", count: 1 }),
      ),
      "Email added. 1 item selected.",
    );
    assert.strictEqual(
      transferNewsInEnglish(TransferListNews.Cleared({ count: 3 })),
      "3 items removed.",
    );
  });
});
