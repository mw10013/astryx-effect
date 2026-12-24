import type { Known } from "#behavior/known.ts";
import {
  type Cause,
  isEditable,
  isKey,
  isPress,
  type Snapshot,
  type Step,
} from "#behavior/trace.ts";

import { subject } from "./subject.ts";

const { reads } = subject.value;
const isRead = (shown: string) => reads(shown)._tag === "Accepted";
const isStored = ({ shown, stored }: Snapshot) => {
  const reading = reads(shown);
  return reading._tag === "Accepted" && reading.value === stored;
};

const hasJustEdited = (done: readonly Step[]) => {
  const last = done.at(-1);
  return (
    last?.do === "type" || (last !== undefined && isKey(last, "Backspace"))
  );
};

const startsLoading = ({ step, before, done }: Cause) =>
  step.do === "decorate" &&
  step.decoration === "loading" &&
  before.focus.on === "field" &&
  !done.some((earlier) => earlier.do === "decorate");

export const known: readonly Known[] = [
  {
    issue: 265,
    rule: "submit-honest",
    message: /^posted .* while the field showed .*, text it has not taken$/u,
    when: ({ step, before }) =>
      isPress(step, "send") &&
      before.focus.on === "field" &&
      !isRead(before.shown) &&
      before.shown !== subject.text?.refused,
  },
  {
    issue: 265,
    rule: "submit-honest",
    message:
      /^posted (?:null|"10:30") while the field showed (?:"2:00 pm", "14:00"|"", null)$/u,
    when: ({ step, before, done }) =>
      isKey(step, "Shift+Enter") &&
      hasJustEdited(done) &&
      isRead(before.shown) &&
      !isStored(before),
  },
  {
    issue: 268,
    rule: "read-only",
    message: /^a read-only field changed its value to null$/u,
    when: ({ step, journey }) =>
      isPress(step, "clear") && journey.state === "read-only",
  },
  {
    issue: 269,
    rule: "focus-kept",
    message: /^focus fell from field to the page$/u,
    when: ({ step, before, done }) =>
      (isPress(step, "clear") || isKey(step, "Tab")) &&
      hasJustEdited(done) &&
      before.shown === "" &&
      before.stored !== null,
  },
  {
    issue: 269,
    rule: "clear",
    message: /^the clear button took focus to body$/u,
    when: ({ step, before, done }) =>
      isPress(step, "clear") &&
      hasJustEdited(done) &&
      before.shown === "" &&
      before.stored !== null,
  },
  {
    issue: 270,
    rule: "clear",
    message: /^the clear button left "10:30"$/u,
    when: ({ step, before, done }) =>
      isPress(step, "clear") &&
      hasJustEdited(done) &&
      before.shown === subject.text?.refused &&
      before.stored !== null,
  },
  {
    issue: 275,
    rule: "focus-kept",
    message: /^the app toggled loading, and focus went from field to body$/u,
    when: startsLoading,
  },
  {
    issue: 275,
    rule: "text-kept",
    message:
      /^the app toggled loading, and "2:00 pm" at \[7,7\] became (?:"" at \[0,0\]|"10:30 AM" at \[8,8\])$/u,
    when: (cause) => startsLoading(cause) && cause.before.text === "2:00 pm",
  },
  {
    issue: 283,
    rule: "takes-effect",
    message:
      /^Arrow(?:Up in a field that shows "2:00 pm" left "(?:12:01|10:31)"|Down in a field that shows "2:00 pm" left "(?:11:59|10:29)")/u,
    when: ({ step, before, done, journey }) =>
      isKey(step, "ArrowUp", "ArrowDown") &&
      isEditable(journey.state) &&
      hasJustEdited(done) &&
      before.shown === "2:00 pm" &&
      !isStored(before),
  },
];
