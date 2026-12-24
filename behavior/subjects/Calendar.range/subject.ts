import {
  accepted,
  type Cause,
  HALF_PICKED,
  isKey,
  type Snapshot,
  type Step,
  type Subject,
} from "#behavior/trace.ts";

const DAYS = {
  field: "2026-11-15",
  "own:d22": "2026-11-22",
  "own:d29": "2026-11-29",
};

const dayOf = (step: Step, page: Snapshot | undefined) => {
  const isUse = isKey(step, "Enter", "Space");
  const on =
    step.do === "press" ? step.part : isUse ? page?.focus.on : undefined;
  return new Map(Object.entries(DAYS)).get(on ?? "");
};
const halfPickedStart = ({ done, seen }: Cause) =>
  done.reduce<string | undefined>((start, step, index) => {
    if (isKey(step, "Escape")) return undefined;
    const day = dayOf(step, seen[index]);
    if (day === undefined) return start;
    return start === undefined ? day : undefined;
  }, undefined);

export const subject: Subject = {
  name: "Calendar.range",
  parts: {
    field: [{ role: "button", name: "Sunday, November 15," }],
    own: {
      d22: {
        role: "button",
        name: "Sunday, November 22,",
        reachedBy: ["ArrowDown"],
      },
      d29: {
        role: "button",
        name: "Sunday, November 29,",
        reachedBy: ["ArrowDown", "ArrowDown"],
      },
      previous: { role: "button", name: "Previous month" },
      next: { role: "button", name: "Next month" },
    },
  },
  variants: ["plain", "span"],
  states: ["value", "read-only", "disabled"],
  value: {
    sample: ["2026-11-15", "2026-11-17"],
    none: [],
    shownBy: "[data-behavior-range]",
    reads: (shown) => accepted(shown === "" ? [] : shown.split(" to ")),
    steps: (_, action, cause) => {
      const day = dayOf(cause.step, cause.before);
      if (!["press", "Enter", "Space"].includes(action) || day === undefined) {
        return undefined;
      }
      const start = halfPickedStart(cause);
      return start === undefined ? HALF_PICKED : [start, day].toSorted();
    },
    halfPickedBy: ".astryx-calendar-range-preview",
    isUnposted: true,
  },
  acts: ["own:previous", "own:next"],
  extra: [
    [
      { do: "press", part: "field" },
      { do: "key", key: "Escape" },
      { do: "press", part: "own:d29" },
      { do: "press", part: "own:d22" },
    ],
    [
      { do: "press", part: "field" },
      { do: "press", part: "own:d22" },
      { do: "press", part: "own:d29" },
      { do: "press", part: "own:d22" },
    ],
  ],
  decorations: [],
  sides: ["effect"],
};
