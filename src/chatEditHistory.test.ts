import { describe, expect, it } from "@effect/vitest";

import { fromText } from "./chatDraft.ts";
import {
  answerOf,
  edited,
  type EditorState,
  newState,
  redone,
  undone,
} from "./chatEditHistory.ts";

const textOf = (value: string) => ({
  draft: fromText(value),
  selection: { start: value.length, end: value.length },
});
const start = newState(textOf(""));
const type = (state: EditorState, value: string, isNewStep = true) =>
  edited(state, textOf(value), isNewStep);

describe("chat edit history", () => {
  it("undoes and redoes steps, and forgets a redo at an edit", () => {
    const one = type(start, "a");
    const two = type(type(one, "ab", false), "abc");
    const back = undone(two);
    expect(back?.draft).toEqual(fromText("ab"));
    expect(back && undone(back)?.draft).toEqual(fromText(""));
    expect(undone(start)).toBeUndefined();
    expect(back && redone(back)).toEqual(two);
    expect(back && redone(type(back, "x"))).toBeUndefined();
  });

  it("goes back over every refused edit with the undo from before them", () => {
    const kept = type(start, "ab");
    const states = [kept, type(kept, "abc"), type(type(kept, "abc"), "abcd")];
    expect(answerOf(states, fromText("abcd"), false)).toEqual({
      _tag: "Kept",
    });
    expect(answerOf(states, fromText("ab"), false)).toEqual({
      _tag: "Refused",
      state: kept,
    });
    expect(answerOf(states, fromText("other"), false)).toEqual({
      _tag: "Rewritten",
    });
  });

  it("takes the draft from before the last edit for the app's own after a send", () => {
    const empty = type(type(start, "secret"), "");
    expect(answerOf([empty, type(empty, "hello")], fromText(""), true)).toEqual(
      { _tag: "Rewritten" },
    );
  });
});
