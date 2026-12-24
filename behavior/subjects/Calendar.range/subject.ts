import { accepted, type Step, type Subject } from "#behavior/trace.ts";

const dateOf = (day: string) => `2026-12-${day.padStart(2, "0")}`;
const dayOf = (step: Step) =>
  step.do === "press"
    ? step.part === "field"
      ? "1"
      : step.part.split("own:d")[1]
    : undefined;
const halfPickedStart = (done: readonly Step[]) =>
  done.reduce<string | undefined>((start, step) => {
    if (step.do === "key" && step.key === "Escape") return undefined;
    const day = dayOf(step);
    if (day === undefined) return start;
    return start === undefined ? day : undefined;
  }, undefined);

export const subject: Subject = {
  name: "Calendar.range",
  parts: {
    field: [{ role: "button", name: "Tuesday, December 1," }],
    own: {
      d8: { role: "button", name: "Tuesday, December 8," },
      d9: { role: "button", name: "Wednesday, December 9," },
      d15: { role: "button", name: "Tuesday, December 15," },
    },
  },
  variants: ["plain"],
  states: ["value"],
  value: {
    sample: [dateOf("1"), dateOf("8")],
    none: [],
    shownBy: "[data-behavior-range]",
    reads: (shown) => accepted(shown === "" ? [] : shown.split(" to ")),
    steps: (_, action, { step, done }) => {
      const start = halfPickedStart(done);
      const end = action === "press" ? dayOf(step) : undefined;
      return start === undefined || end === undefined
        ? undefined
        : [start, end]
            .toSorted((a, b) => Number(a) - Number(b))
            .map((day) => dateOf(day));
    },
    halfPickedBy: ".astryx-calendar-range-preview",
    isUnposted: true,
  },
  misses: [
    {
      why: "a calendar is one Tab stop, and arrow keys reach the other days",
      when: ({ step }) => step.do === "tab-to" && step.part !== "field",
    },
  ],
  extra: [
    [
      { do: "press", part: "own:d9" },
      { do: "key", key: "Escape" },
      { do: "press", part: "own:d15" },
      { do: "press", part: "own:d8" },
    ],
    [
      { do: "press", part: "own:d9" },
      { do: "press", part: "own:d15" },
    ],
    [
      { do: "press", part: "own:d15" },
      { do: "press", part: "own:d8" },
      { do: "press", part: "field" },
      { do: "press", part: "own:d9" },
    ],
  ],
  decorations: [],
  sides: ["effect"],
};
