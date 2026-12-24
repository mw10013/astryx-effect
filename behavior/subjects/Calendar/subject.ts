import { accepted, type Subject } from "#behavior/trace.ts";

const dateOf = (day: string) => `2026-12-${day.padStart(2, "0")}`;

export const subject: Subject = {
  name: "Calendar",
  parts: {
    field: [{ role: "button", name: "Tuesday, December 1," }],
    own: {
      d8: { role: "button", name: "Tuesday, December 8," },
      d9: { role: "button", name: "Wednesday, December 9," },
    },
  },
  variants: ["plain"],
  states: ["value", "empty"],
  value: {
    sample: dateOf("1"),
    none: null,
    shownBy: "[data-behavior-day]",
    reads: (shown) => accepted(shown === "" ? null : shown),
    steps: (_, action, { step }) =>
      action !== "press" || step.do !== "press"
        ? undefined
        : dateOf(step.part === "field" ? "1" : step.part.slice("own:d".length)),
    isUnposted: true,
  },
  misses: [
    {
      why: "a calendar is one Tab stop, and arrow keys reach the other days",
      when: ({ step }) => step.do === "tab-to" && step.part !== "field",
    },
  ],
  decorations: [],
  sides: ["effect"],
};
