import { accepted, type Subject } from "#behavior/trace.ts";

const DAYS = {
  field: "2026-11-15",
  "own:d17": "2026-11-17",
  "own:d22": "2026-11-22",
};

export const subject: Subject = {
  name: "Calendar",
  parts: {
    field: [{ role: "button", name: "Sunday, November 15," }],
    own: {
      d17: {
        role: "button",
        name: "Tuesday, November 17,",
        reachedBy: ["ArrowRight", "ArrowRight"],
      },
      d22: {
        role: "button",
        name: "Sunday, November 22,",
        reachedBy: ["ArrowDown"],
      },
      previous: { role: "button", name: "Previous month" },
      next: { role: "button", name: "Next month" },
    },
  },
  variants: ["plain"],
  states: ["value", "empty", "read-only", "disabled"],
  value: {
    sample: DAYS.field,
    none: null,
    shownBy: "[data-behavior-day]",
    reads: (shown) => accepted(shown === "" ? null : shown),
    steps: (_, action, { step, before }) => {
      const on = "part" in step ? step.part : before.focus.on;
      return ["press", "Enter", "Space"].includes(action)
        ? new Map(Object.entries(DAYS)).get(on)
        : undefined;
    },
    isUnposted: true,
  },
  acts: ["own:previous", "own:next"],
  roves: {
    names: [
      "Sunday, November 15, 2026",
      "Monday, November 16, 2026",
      "Tuesday, November 17, 2026",
      "Wednesday, November 18, 2026",
      "Thursday, November 19, 2026",
      "Friday, November 20, 2026",
      "Saturday, November 21, 2026",
    ],
    next: "ArrowRight",
    previous: "ArrowLeft",
    loops: "leave",
  },
  decorations: [],
  sides: ["effect"],
};
