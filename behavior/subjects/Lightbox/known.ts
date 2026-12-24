import type { Known } from "#behavior/known.ts";
import { isKey, isPress } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 289,
    rule: "focus-kept",
    message: /^focus fell from own:(?:close|next) to the page$/u,
    when: ({ step, before }) =>
      before.stored === "1" &&
      (isPress(step, "own:next") ||
        (isKey(step, "Enter", "Space") && before.focus.on === "own:next")),
  },
];
