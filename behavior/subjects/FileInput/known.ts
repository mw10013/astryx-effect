import type { Known } from "#behavior/known.ts";
import { type Cause, isEditable, isKey, isPress } from "#behavior/trace.ts";

const clears = ({ step, before, state }: Cause) =>
  isEditable(state) &&
  before.shown !== "" &&
  (isPress(step, "clear") ||
    (isKey(step, "Enter", "Space") && before.focus.on === "clear"));

export const known: readonly Known[] = [
  {
    issue: 290,
    rule: "focus-kept",
    message: /^focus fell from .* to (?:the page|the dialog's box)$/u,
    when: clears,
  },
  {
    issue: 290,
    rule: "clear",
    message: /^the clear button took focus to (?:body|dialog "Booking")$/u,
    when: clears,
  },
];
