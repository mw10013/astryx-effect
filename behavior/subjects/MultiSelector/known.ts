import type { Known } from "#behavior/known.ts";
import { isKey, isPress, type Step } from "#behavior/trace.ts";

const isSpaceFirst = (step: Step) =>
  isKey(step, "Space") || (step.do === "type" && step.text.startsWith(" "));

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
    issue: 262,
    rule: "text-kept",
    message:
      /^typed " (?:b1 )?", expected " (?:b1 )?", the field holds "(?:b1 )?"$/u,
    when: ({ step, before }) =>
      isSpaceFirst(step) && before.focus.on === "text" && before.text === "",
  },
  {
    issue: 273,
    rule: "one-layer",
    message: /^a press outside with dialog > popup open left nothing open$/u,
    when: ({ step, before }) =>
      isPress(step, "blank") && before.layers.join(" > ") === "dialog > popup",
  },
];
