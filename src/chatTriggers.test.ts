import { describe, expect, it } from "@effect/vitest";

import { matchTrigger } from "./chatTriggers.ts";

const triggers = [
  { character: "@", hasMultiWordQuery: true },
  { character: "/" },
  { character: "#" },
];

describe("matchTrigger", () => {
  it.each([
    ["@", "@", ""],
    ["hi @an", "@", "an"],
    ["hi\n/rep", "/", "rep"],
    ["@ana ruiz", "@", "ana ruiz"],
    ["@ana @be", "@", "be"],
    ["@ana /re", "/", "re"],
    ["#a#b", "#", "a#b"],
  ])("finds the trigger that ends %j", (text, character, query) => {
    expect(matchTrigger(text, triggers)).toEqual({
      character,
      query,
      length: character.length + query.length,
    });
  });

  it.each([
    "mail ana@example",
    "a/b",
    "/rep done",
    "@ ana",
    "@ana\nruiz",
    `@${"a".repeat(65)}`,
    "",
  ])("finds none in %j", (text) => {
    expect(matchTrigger(text, triggers)).toBeUndefined();
  });

  it("ignores a trigger without a character", () => {
    expect(matchTrigger("hi", [{ character: "" }])).toBeUndefined();
  });
});
