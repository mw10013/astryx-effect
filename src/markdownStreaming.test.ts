import { assert, describe, it } from "@effect/vitest";

import { closeUnfinished } from "./markdownStreaming.ts";

describe("closeUnfinished", () => {
  it.each([
    ["a **bold", "a **bold**"],
    ["a **bold and *both", "a **bold and *both***"],
    ["a **", "a "],
    ["a **bold** b", "a **bold** b"],
    ["a **bold ", "a **bold** "],
    ["2 * 3 is 6", "2 * 3 is 6"],
    ["* item with **bold", "* item with **bold**"],
    [String.raw`a \*star`, String.raw`a \*star`],
    ["a ~~gone", "a ~~gone~~"],
    ["run `vp **test", "run `vp **test`"],
    ["run `a` and `", "run `a` and "],
  ])("closes the marks of %j", (source, expected) => {
    assert.strictEqual(closeUnfinished(source), expected);
  });

  it.each([
    ["see [the gui", "see "],
    ["see [the guide](https://exa", "see "],
    ["see ![alt](x", "see "],
    ["see [the guide](/x) now", "see [the guide](/x) now"],
    ["cited [1] here", "cited [1] here"],
    ["text\n-", "text\n"],
    ["text\n##", "text\n"],
    ["- one\n- ", "- one\n"],
    ["- one\n- [", "- one\n- "],
  ])("holds back the unfinished end of %j", (source, expected) => {
    assert.strictEqual(closeUnfinished(source), expected);
  });

  it("leaves the code of an open fence alone", () => {
    const source = "```ts\nconst a = b * c[";
    assert.strictEqual(closeUnfinished(source), source);
    assert.strictEqual(closeUnfinished("```\na\n``"), "```\na\n");
    assert.strictEqual(
      closeUnfinished("```\na\n```\n\n**b"),
      "```\na\n```\n\n**b**",
    );
  });
});
