import { assert, it } from "@effect/vitest";

import { inlineChanges, pairedLines, readCodeDiff } from "./codeDiffModel.ts";

it("uses the line ranges in a patch and pairs edits without changing their anchors", () => {
  const { hunks, added, removed } = readCodeDiff({
    patch: "@@ -8,2 +19,3 @@\n\n-old\n+first\n+second",
  });
  assert.equal(added, 2);
  assert.equal(removed, 1);
  assert.deepEqual(
    pairedLines(hunks[0]?.lines ?? []).map(([old, next]) => [
      old?.old,
      next?.new,
    ]),
    [
      [8, 19],
      [9, 20],
      [undefined, 21],
    ],
  );
});

it("preserves context and line ranges when comparing text", () => {
  const { hunks, added, removed } = readCodeDiff({
    before: "keep\nold\nkeep\nother\nkeep",
    after: "keep\nnew\nkeep\nreplacement\nkeep",
    contextLines: 0,
  });
  assert.equal(added, 2);
  assert.equal(removed, 2);
  assert.deepEqual(
    hunks.map(({ header }) => header),
    ["@@ -2 +2 @@", "@@ -4 +4 @@"],
  );
  assert.deepEqual(inlineChanges("timeout = 30", "timeout = 50", "word"), [
    [[10, 12]],
    [[10, 12]],
  ]);
});
