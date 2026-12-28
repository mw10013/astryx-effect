import { assert, it } from "@effect/vitest";

import { chatMessagesChange } from "./chatMessageIds.ts";

const change = (
  previous: readonly string[],
  next: readonly string[],
  conversationId = "a",
) =>
  chatMessagesChange(
    { conversationId: "a", messageIds: previous },
    { conversationId, messageIds: next },
  );

it("tells a new message at the end from history above", () => {
  assert.strictEqual(change(["3", "4"], ["3", "4", "5"]), "appended");
  assert.strictEqual(change(["3", "4"], ["1", "2", "3", "4"]), undefined);
  assert.strictEqual(change(["3", "4"], ["2", "3", "4", "5"]), "appended");
});

it("sees a new message in a list that drops its first", () => {
  assert.strictEqual(change(["1", "2", "3"], ["2", "3", "4"]), "appended");
});

it("takes growth of the last message, and removals, as no new message", () => {
  assert.strictEqual(change(["1", "2"], ["1", "2"]), undefined);
  assert.strictEqual(change(["1", "2"], ["1"]), undefined);
  assert.strictEqual(change(["1", "2"], []), undefined);
});

it("opens another conversation, and one whose first messages arrive", () => {
  assert.strictEqual(change(["1", "2"], ["1", "2"], "b"), "opened");
  assert.strictEqual(change(["1"], [], "b"), "opened");
  assert.strictEqual(change([], ["1", "2"]), "opened");
});
