import type { Known } from "#behavior/known.ts";
import { isKey } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 289,
    rule: "focus-kept",
    message: /^focus fell from own:(?:close|next|previous) to the page$/u,
    when: ({ step, before }) =>
      step.do === "use-up" ||
      (before.stored === "1" &&
        ["own:next", "own:previous"].some(
          (part) =>
            (step.do === "press" && step.part === part) ||
            (isKey(step, "Enter", "Space") && before.focus.on === part),
        )),
  },
];
