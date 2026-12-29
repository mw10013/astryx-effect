import { assert, it } from "@effect/vitest";

import { readResults, type SpeechResult } from "./speechResults.ts";

const result = (transcript: string, isFinal: boolean): SpeechResult => ({
  isFinal,
  length: 1,
  0: { transcript },
});

it("joins what is unsure into one utterance", () => {
  assert.deepStrictEqual(
    readResults([result("how did", false), result(" store", false)], 0),
    {
      settled: 0,
      heard: [{ utterance: 0, text: "how did store", isFinal: false }],
    },
  );
});

it("reports each final result once and goes on after it", () => {
  const first = result("how did store 14 do", true);
  assert.deepStrictEqual(readResults([first, result(" and", false)], 0), {
    settled: 1,
    heard: [
      { utterance: 0, text: "how did store 14 do", isFinal: true },
      { utterance: 1, text: " and", isFinal: false },
    ],
  });
  assert.deepStrictEqual(
    readResults([first, result(" and store 9", true)], 1),
    {
      settled: 2,
      heard: [{ utterance: 1, text: " and store 9", isFinal: true }],
    },
  );
  assert.deepStrictEqual(readResults([first], 1), { settled: 1, heard: [] });
});
