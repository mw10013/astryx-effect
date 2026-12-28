import { assert, it } from "@effect/vitest";

import { hasNewLastMessage } from "./chatMessageIds.ts";

it("tells a new message at the end from history above", () => {
  assert.isTrue(hasNewLastMessage(["3", "4"], ["3", "4", "5"]));
  assert.isFalse(hasNewLastMessage(["3", "4"], ["1", "2", "3", "4"]));
  assert.isTrue(hasNewLastMessage(["3", "4"], ["2", "3", "4", "5"]));
});

it("sees a new message in a list that drops its first", () => {
  assert.isTrue(hasNewLastMessage(["1", "2", "3"], ["2", "3", "4"]));
});

it("takes growth of the last message, and removals, as no new message", () => {
  assert.isFalse(hasNewLastMessage(["1", "2"], ["1", "2"]));
  assert.isFalse(hasNewLastMessage(["1", "2"], ["1"]));
  assert.isFalse(hasNewLastMessage(["1", "2"], []));
});

it("takes the first messages of a conversation as its opening", () => {
  assert.isFalse(hasNewLastMessage([], ["1", "2"]));
});
