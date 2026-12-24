import type { Known } from "#behavior/known.ts";
import { isKey } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 258,
    rule: "text-kept",
    message: /^typed ".{2,}", expected .*, the field holds "(?:yz|1 )"$/u,
    when: ({ step, before: { selection }, journey }) =>
      step.do === "type" &&
      selection !== null &&
      selection[0] < selection[1] &&
      (journey.variant === "create" || !step.text.startsWith(" ")),
  },
  {
    issue: 258,
    rule: "text-kept",
    message: /^typed "xyz", expected "Disxyzc", the field holds "Disyzxc"$/u,
    when: ({ step, before, done }) => {
      const [arrow, left] = done.slice(-2);
      return (
        before.focus.on === "text" &&
        step.do === "type" &&
        arrow !== undefined &&
        isKey(arrow, "ArrowDown") &&
        left !== undefined &&
        isKey(left, "ArrowLeft")
      );
    },
  },
  {
    issue: 291,
    rule: "focus-kept",
    message: /^focus fell from text to the page$/u,
    when: ({ step, before }) =>
      step.do === "lock" &&
      step.to === "read-only" &&
      before.focus.on === "text",
  },
];
