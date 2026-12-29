import { describe, expect, it } from "@effect/vitest";

import {
  inGroupOrder,
  resultsOf,
  type SearchAnswer,
  takeAnswer,
} from "./searchCombobox.ts";

const paris = { value: "par", label: "Paris" };
const parma = { value: "pmf", label: "Parma" };
const asked = (
  id: number,
  query: string,
  answer: SearchAnswer | null = null,
) => ({
  unsentQuery: null,
  asked: { id, query },
  answer,
  answeredQuery: answer === null ? null : query,
  isSlow: true,
});
const found = { id: 2, items: [paris, parma] };

describe("takeAnswer", () => {
  it("takes the answer to the last question alone", () => {
    const waiting = asked(3, "parm", found);
    expect(takeAnswer(waiting, found)).toBe(waiting);
    expect(takeAnswer(waiting, { id: 4, items: [] })).toBe(waiting);
    const answer = { id: 3, items: [parma] };
    expect(takeAnswer(waiting, answer)).toStrictEqual({
      ...waiting,
      answer,
      answeredQuery: "parm",
      isSlow: false,
    });
  });

  it("goes on waiting while an answer is loading, and keeps the last rows until it holds one", () => {
    const waiting = asked(3, "parm", found);
    expect(takeAnswer(waiting, { id: 3, items: [], isLoading: true })).toBe(
      waiting,
    );
    const partial = { id: 3, items: [parma], isLoading: true };
    const state = takeAnswer(waiting, partial);
    expect(resultsOf(state, undefined)).toMatchObject({
      rows: [parma],
      isHeldBack: false,
      isBusy: true,
    });
  });
});

describe("resultsOf", () => {
  it("holds back an earlier question's rows, or keeps the ones that fit an optimistic query", () => {
    const waiting = asked(3, "parm", found);
    expect(resultsOf(waiting, undefined)).toMatchObject({
      rows: [paris, parma],
      isHeldBack: true,
    });
    expect(resultsOf(waiting, " PARM")).toMatchObject({
      rows: [parma],
      isHeldBack: false,
    });
  });

  it.each([
    ["blank", { ...asked(1, "x"), isSlow: false }],
    ["searching", asked(1, "x")],
    ["settled", { ...asked(2, "x", { id: 1, items: [] }), isSlow: false }],
    ["failed", asked(1, "x", { id: 1, error: "Down" })],
    ["untyped", asked(1, "", { id: 1, items: [] })],
    ["settled", asked(1, "x", { id: 1, items: [] })],
  ])("calls an empty list %s", (note, state) => {
    expect(resultsOf(state, undefined).note).toBe(note);
  });
});

describe("inGroupOrder", () => {
  it("joins each group where it starts", () => {
    const items = [
      { value: "1", group: "b" },
      { value: "2" },
      { value: "3", group: "a" },
      { value: "4", group: "b" },
    ];
    const order = (ungrouped: "first" | "last") =>
      inGroupOrder(items, ungrouped)
        .map(({ value }) => value)
        .join("");
    expect(order("first")).toBe("2143");
    expect(order("last")).toBe("1432");
  });
});
