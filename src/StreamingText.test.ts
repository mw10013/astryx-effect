import { assert, it } from "@effect/vitest";

import { wholeCharacters } from "./StreamingText.ts";

it("cuts text between whole characters", () => {
  assert.strictEqual(wholeCharacters("a👩‍👩‍👧b", 3), "a");
  assert.strictEqual(wholeCharacters("abc", 2), "ab");
  assert.strictEqual(wholeCharacters("abc", 9), "abc");
});
