import type { Known } from "#behavior/known.ts";
import { type Cause, isKey } from "#behavior/trace.ts";

const isEscapeOnceDisabled = ({ step, before, state }: Cause) =>
  isKey(step, "Escape") &&
  state === "disabled" &&
  before.layers.join(" > ") === "dialog > popup";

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
    message: /^focus fell from (?:text|option "[^"]+") to the page$/u,
    when: ({ step, before }) =>
      step.do === "lock" &&
      step.to === "read-only" &&
      before.layers.includes("popup"),
  },
  {
    issue: 299,
    rule: "read-only",
    message: /^a field turned disabled kept its list open$/u,
    when: ({ step, before, journey }) =>
      journey.variant === "plain" &&
      step.do === "lock" &&
      step.to === "disabled" &&
      before.layers.includes("popup"),
  },
  {
    issue: 299,
    rule: "focus-kept",
    message: /^focus fell from option "On sale" to the dialog's box$/u,
    when: isEscapeOnceDisabled,
  },
  {
    issue: 299,
    rule: "one-layer",
    message:
      /^Escape closed the popup and gave focus to dialog "Booking", not field$/u,
    when: isEscapeOnceDisabled,
  },
];
