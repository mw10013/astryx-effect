import type { Known } from "#behavior/known.ts";
import { isKey, isPress, type Step } from "#behavior/trace.ts";

const isSpaceFirst = (step: Step) =>
  isKey(step, "Space") || (step.do === "type" && step.text.startsWith(" "));

const hasOpenedUnseen = (done: readonly Step[]) => {
  let isOpen = false;
  for (const step of done) {
    if (isKey(step, "ArrowDown", "ArrowUp")) isOpen = true;
    if (isKey(step, "Escape")) isOpen = false;
    if (isPress(step, "field") || isKey(step, "Enter", "Space")) {
      isOpen = !isOpen;
    }
  }
  return isOpen;
};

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
  {
    issue: 284,
    rule: "one-layer",
    message: /^Escape with dialog open left dialog open$/u,
    when: ({ step, before, done, journey }) =>
      isKey(step, "Escape") &&
      journey.variant === "plain" &&
      journey.state.startsWith("read-only") &&
      before.layers.join(" > ") === "dialog" &&
      before.focus.on === "field" &&
      hasOpenedUnseen(done),
  },
];
