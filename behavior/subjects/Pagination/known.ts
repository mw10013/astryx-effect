import type { Known } from "#behavior/known.ts";
import { isKey, isPress } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 289,
    rule: "focus-kept",
    message: /^focus fell from (?:field|own:previous) to the page$/u,
    when: ({ step, before }) =>
      step.do === "use-up" ||
      (before.stored === "4" &&
        (isPress(step, "field") ||
          (isKey(step, "Enter", "Space") && before.focus.on === "field"))),
  },
];
