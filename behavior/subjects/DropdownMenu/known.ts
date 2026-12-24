import type { Known } from "#behavior/known.ts";
import { type Cause, isKey } from "#behavior/trace.ts";

const isEscapeOnceDisabled = ({ step, before, state }: Cause) =>
  isKey(step, "Escape") &&
  state === "disabled" &&
  before.layers.join(" > ") === "dialog > popup";

export const known: readonly Known[] = [
  {
    issue: 299,
    rule: "read-only",
    message: /^a field turned disabled kept its list open$/u,
    when: ({ step, before }) =>
      step.do === "lock" &&
      step.to === "disabled" &&
      before.layers.includes("popup"),
  },
  {
    issue: 299,
    rule: "focus-kept",
    message: /^focus fell from menuitem "Rename" to the dialog's box$/u,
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
