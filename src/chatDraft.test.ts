import { describe, expect, it } from "@effect/vitest";

import * as ChatDraft from "./chatDraft.ts";

const ana = { id: "ana", value: "@ana", label: "Ana Ruiz" };
const token = ChatDraft.tokenSegment(ana);
const text = ChatDraft.textSegment;
const draft = ChatDraft.fromSegments([text("hi "), token, text(" there")]);

describe("chat draft", () => {
  it("joins neighboring texts and drops empty ones", () => {
    expect(
      ChatDraft.fromSegments([text("a"), text(""), text("b"), token, text("")])
        .segments,
    ).toEqual([text("ab"), token]);
  });

  it("serializes each token as its value", () => {
    expect(ChatDraft.serialize(draft)).toBe("hi @ana there");
  });

  it("is empty with spaces alone, not with a token", () => {
    expect(ChatDraft.isEmpty(ChatDraft.fromText(" \n"))).toBe(true);
    expect(ChatDraft.isEmpty(ChatDraft.fromSegments([token]))).toBe(false);
  });

  it("slices and replaces with a token as one place", () => {
    expect(ChatDraft.draftLength(draft)).toBe(10);
    expect(ChatDraft.sliceDraft(draft, { start: 3, end: 4 }).segments).toEqual([
      token,
    ]);
    expect(
      ChatDraft.serialize(
        ChatDraft.replaceRange(
          draft,
          { start: 1, end: 6 },
          ChatDraft.fromText("X"),
        ),
      ),
    ).toBe("hXhere");
  });

  it("puts a token's text in its place", () => {
    const expanded = ChatDraft.expandToken(draft, "ana");
    expect(expanded).toEqual(ChatDraft.fromText("hi @ana there"));
    expect(ChatDraft.tokenOffset(draft, "ana")).toBe(3);
    expect(ChatDraft.tokenOffset(expanded, "ana")).toBeUndefined();
  });

  it("reads the text before a place back to the nearest token", () => {
    expect(ChatDraft.textBefore(draft, 2)).toBe("hi");
    expect(ChatDraft.textBefore(draft, 4)).toBe("");
    expect(ChatDraft.textBefore(draft, 6)).toBe(" t");
  });

  it.each([
    ["hello world", "hello, world", 2, 2],
    ["hello world", "hello, world", 9, 10],
    ["hello", "HELLO", 3, 3],
    ["hello", "hello there", 5, 11],
    ["hello", "", 5, 0],
    ["aaa", "aa", 1, 1],
  ])("moves a caret in %j to %j from %i to %i", (from, to, at, expected) => {
    expect(
      ChatDraft.moveOffset(
        ChatDraft.fromText(from),
        ChatDraft.fromText(to),
        at,
      ),
    ).toBe(expected);
  });

  it("finds an id no token has", () => {
    expect(ChatDraft.freshId("chip", new Set(["chip-1", "chip-2"]))).toBe(
      "chip-3",
    );
  });

  it("gives a second token with the same id one of its own", () => {
    const twice = ChatDraft.append(draft, ChatDraft.fromSegments([token]));
    const ids = ChatDraft.tokensOf(twice).map(({ id }) => id);
    expect(ids).toEqual(["ana", "ana-1"]);
    expect(ChatDraft.serialize(twice)).toBe("hi @ana there@ana");
  });

  it("changes tokens by id", () => {
    const done = ChatDraft.tokenSegment({ ...ana, label: "Ana R." });
    const changed = new Map([["ana", done]]);
    expect(ChatDraft.withTokens(draft, changed).segments[1]).toEqual(done);
  });

  it("finds a range again after an edit elsewhere, and not after one in it", () => {
    const range = { start: 4, end: 9 };
    const move = (to: string) =>
      ChatDraft.moveRange(
        ChatDraft.fromText("say hello now"),
        ChatDraft.fromText(to),
        range,
      );
    expect(move("I say hello now")).toEqual({ start: 6, end: 11 });
    expect(move("say hello")).toEqual(range);
    expect(move("say hullo now")).toBeUndefined();
  });
});
