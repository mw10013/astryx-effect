import { isPress, type Step, type Subject } from "#behavior/trace.ts";

import { readDate, TODAY } from "../DateInput/subject.ts";

const THURSDAY = "2026-11-19";

const typed = (text: string): readonly Step[] => [
  { do: "press", part: "own:text" },
  { do: "key", key: "ControlOrMeta+A" },
  { do: "type", text },
];
const PRESS: Step = { do: "press", part: "field" };
const ESCAPE: Step = { do: "key", key: "Escape" };

/** The same field, from its calendar button. */
export const subject: Subject = {
  name: "DateInput.calendar",
  parts: {
    field: [
      { role: "button", name: "Open calendar" },
      { role: "button", name: "Close calendar" },
    ],
    own: {
      text: { role: "textbox", name: "Start date" },
      thursday: {
        role: "button",
        name: "Thursday, November 19,",
        isInPopup: true,
        closes: true,
        // From the 16th, the value and today.
        reachedBy: ["Enter", "ArrowRight", "ArrowRight", "ArrowRight"],
      },
      next: {
        role: "button",
        name: "Next month",
        isInPopup: true,
        // December is the last month `MAX` allows.
        runsOut: true,
        reachedBy: ["Enter", "Shift+Tab"],
      },
    },
  },
  variants: ["bounded"],
  states: ["empty", "value", "disabled"],
  popup: "dialog",
  value: {
    sample: TODAY,
    none: null,
    shownBy: ".astryx-date-input input[type=text]",
    reads: readDate,
    steps: (_, action, { step, before }) =>
      ["press", "Enter", "Space"].includes(action) &&
      ("part" in step ? step.part : before.focus.on) === "own:thursday"
        ? THURSDAY
        : undefined,
  },
  misses: [
    {
      why: "a calendar has no text to press or drag over",
      when: ({ step, before }) =>
        (isPress(step, "layer") || step.do === "drag") &&
        before.layers.at(-1) === "popup",
    },
    {
      why: "a disabled field opens no calendar",
      when: ({ step, state }) =>
        state === "disabled" &&
        (isPress(step, "own:thursday") || isPress(step, "own:next")),
    },
  ],
  decorations: ["loading", "error"],
  extra: [
    [...typed("11/20/2026"), PRESS],
    [...typed("11/20/2026"), PRESS, ESCAPE],
    [...typed("12/26/2026"), PRESS, ESCAPE],
    [...typed("soon"), PRESS, { do: "press", part: "own:thursday" }],
    [PRESS, { do: "press", part: "own:next" }, ESCAPE],
    [PRESS, { do: "press", part: "own:text" }],
  ],
  sides: ["effect"],
};
