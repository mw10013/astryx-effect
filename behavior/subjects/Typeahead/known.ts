import type { Known } from "#behavior/known.ts";
import {
  isEditable,
  isKey,
  isPress,
  type Snapshot,
  type Step,
} from "#behavior/trace.ts";

const isListOpen = ({ layers }: Snapshot) => layers.includes("popup");

const isSpaceFirst = (step: Step) =>
  isKey(step, "Space") || (step.do === "type" && step.text.startsWith(" "));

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
  {
    issue: 262,
    rule: "text-kept",
    message:
      /^typed " (?:b1 )?", expected " (?:b1 )?", the field holds "(?:|b1 |New York|London)"$/u,
    when: ({ step, before, journey }) =>
      isSpaceFirst(step) &&
      isEditable(journey.state) &&
      isListOpen(before) &&
      before.focus.on === "field" &&
      before.text === "",
  },
  {
    issue: 266,
    rule: "read-only",
    message: /^a read-only(?:-empty)? field opened its list$/u,
    when: ({ step, before, journey }) =>
      journey.variant === "entries-on-focus" &&
      journey.state.startsWith("read-only") &&
      before.focus.on !== "field" &&
      (isPress(step, "field") ||
        (step.do === "tab-to" && journey.state === "read-only-empty")),
  },
  {
    issue: 266,
    rule: "read-only",
    message: /^a read-only field opened its list$/u,
    when: ({ step, before, journey }) =>
      journey.state === "read-only" &&
      isKey(step, "ArrowDown", "ArrowUp") &&
      before.focus.on === "field" &&
      !isListOpen(before),
  },
  {
    issue: 266,
    rule: "read-only",
    message: /^a read-only(?:-empty)? field submitted 0 times$/u,
    when: ({ step, before, journey }) =>
      journey.state.startsWith("read-only") &&
      isKey(step, "Enter") &&
      isListOpen(before),
  },
  {
    issue: 271,
    rule: "one-layer",
    message:
      /^Escape with dialog open changed the value from "[a-z]+" to null$/u,
    when: ({ step, before, journey }) =>
      isKey(step, "Escape") &&
      isEditable(journey.state) &&
      before.layers.join(" > ") === "dialog" &&
      before.focus.on === "field" &&
      before.stored !== null &&
      before.shown !== " ",
  },
  {
    issue: 272,
    rule: "submit-honest",
    message: /^posted "par" while the field showed " ", null$/u,
    when: ({ step, before, done }) =>
      isKey(step, "Enter", "Shift+Enter") &&
      done.at(-1)?.do === "key" &&
      isSpaceFirst(done.at(-1) ?? step) &&
      before.shown === " " &&
      before.stored !== null &&
      !isListOpen(before),
  },
  {
    issue: 273,
    rule: "one-layer",
    message: /^a press outside with dialog > popup open left nothing open$/u,
    when: ({ step, before }) =>
      isPress(step, "blank") && before.layers.join(" > ") === "dialog > popup",
  },
];
