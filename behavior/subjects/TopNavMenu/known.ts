import type { Known } from "#behavior/known.ts";
import { isPress } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 293,
    rule: "one-layer",
    message: /^a press outside with dialog > popup open left nothing open$/u,
    when: ({ step, before }) =>
      isPress(step, "blank") && before.layers.includes("dialog"),
  },
];
