import type { Known } from "#behavior/known.ts";
import { isEditable, isKey } from "#behavior/trace.ts";

export const known: readonly Known[] = [
  {
    issue: 258,
    rule: "text-kept",
    message: /^typed ".{2,}", expected .*, the field holds "(?:on|zz|yz|1 )"$/u,
    when: ({ step, before: { text, selection, focus }, journey }) =>
      step.do === "type" &&
      isEditable(journey.state) &&
      focus.on === "field" &&
      text !== null &&
      selection !== null &&
      selection[0] < selection[1] &&
      !(text === "Paris" && step.text.startsWith(" ")),
  },
  {
    issue: 258,
    rule: "text-kept",
    message: /^typed "xyz", expected "L?oxyzn", the field holds "L?oyzxn"$/u,
    when: ({ step, done }) => {
      const [arrow, left] = done.slice(-2);
      return (
        step.do === "type" &&
        arrow !== undefined &&
        isKey(arrow, "ArrowDown") &&
        left !== undefined &&
        isKey(left, "ArrowLeft")
      );
    },
  },
];
