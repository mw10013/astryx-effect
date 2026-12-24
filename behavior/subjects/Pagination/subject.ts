import { accepted, type Subject } from "#behavior/trace.ts";

export const PAGES = 5;

const targetOf = (from: number, on: string) =>
  ({
    field: from + 1,
    "own:previous": from - 1,
    "own:two": 2,
  })[on];

export const subject: Subject = {
  name: "Pagination",
  parts: {
    field: [{ role: "button", name: "Go to next page", runsOut: true }],
    own: {
      previous: { role: "button", name: "Go to previous page", runsOut: true },
      two: { role: "button", name: "Go to page 2" },
    },
  },
  variants: ["pages"],
  states: ["value", "disabled"],
  value: {
    sample: "3",
    none: null,
    shownBy: '[aria-current="page"]',
    reads: (shown) => accepted(shown),
    steps: (from, action, { step, before }) => {
      const on = "part" in step ? step.part : before.focus.on;
      if (!["press", "Enter", "Space"].includes(action)) return undefined;
      const to = targetOf(Number(from), on);
      return to === undefined
        ? undefined
        : String(Math.min(PAGES, Math.max(1, to)));
    },
    isUnposted: true,
  },
  decorations: [],
  sides: ["effect"],
};
