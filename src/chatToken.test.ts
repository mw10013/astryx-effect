import { assert, describe, it } from "@effect/vitest";

import { type ChatToken, splitTokens } from "./chatToken.ts";

const ana: ChatToken = { id: "1", value: "@ana", label: "Ana" };
const anabel: ChatToken = { id: "2", value: "@anabel", label: "Anabel" };

describe("splitTokens", () => {
  it("puts each token where its value stands", () => {
    assert.deepStrictEqual(splitTokens("Hi @ana, meet @ana.", [ana]), [
      "Hi ",
      ana,
      ", meet ",
      ana,
      ".",
    ]);
    assert.deepStrictEqual(splitTokens("@ana", [ana]), [ana]);
  });

  it("prefers the longer of two values that start alike, in any order", () => {
    for (const tokens of [
      [ana, anabel],
      [anabel, ana],
    ])
      assert.deepStrictEqual(splitTokens("@anabel and @ana", tokens), [
        anabel,
        " and ",
        ana,
      ]);
  });

  it("reads a value as text, not as a pattern", () => {
    const file: ChatToken = { id: "3", value: "[a.ts](+)", label: "a.ts" };
    assert.deepStrictEqual(splitTokens("see [a.ts](+) axts", [file]), [
      "see ",
      file,
      " axts",
    ]);
  });

  it("gives tokens that share a value its places in order", () => {
    const again = { ...ana, id: "5" };
    assert.deepStrictEqual(splitTokens("@ana @ana @ana", [ana, again]), [
      ana,
      " ",
      again,
      " ",
      again,
    ]);
  });

  it("takes a pasted document as a value", () => {
    const paste = { id: "6", value: "x".repeat(100_000), label: "Pasted" };
    assert.deepStrictEqual(splitTokens(`See ${paste.value}`, [paste]), [
      "See ",
      paste,
    ]);
  });

  it("ignores an empty value", () => {
    const empty: ChatToken = { id: "4", value: "", label: "Nothing" };
    assert.deepStrictEqual(splitTokens("Hi", [empty]), ["Hi"]);
    assert.deepStrictEqual(splitTokens("", [empty, ana]), []);
  });
});
