import { accepted, NOT_TAKEN, STATES, type Subject } from "#behavior/trace.ts";

export const MIN = "09:00";
export const MAX = "17:00";

const NOON = 12 * 60;
const TIME = /^(?<h>\d{1,2}):(?<m>\d{2})\s*(?<period>am|pm)?$/iu;

const minutes = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};
const timeAt = (at: number) =>
  `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;

const field = { role: "textbox", name: "Start time" };

export const subject: Subject = {
  name: "TimeInput",
  parts: {
    field: [field],
    clear: { role: "button", name: "Clear" },
  },
  variants: ["bounded"],
  states: STATES,
  text: {
    is: "value",
    good: "2:00 pm",
    refused: "7:00 pm",
    unreadable: "soon",
  },
  value: {
    sample: "10:30",
    none: null,
    reads: (shown) => {
      if (shown.trim() === "") return accepted(null);
      const parts = TIME.exec(shown.trim())?.groups;
      if (parts === undefined) return NOT_TAKEN;
      const typed = Number(parts.h);
      const period = parts.period?.toLowerCase();
      if (typed > 23 || (period !== undefined && (typed < 1 || typed > 12))) {
        return NOT_TAKEN;
      }
      const hour =
        period === undefined
          ? typed
          : (typed % 12) + (period === "pm" ? 12 : 0);
      const time = `${String(hour).padStart(2, "0")}:${parts.m ?? ""}`;
      return time < MIN || time > MAX ? NOT_TAKEN : accepted(time);
    },
    steps: (from, key) => {
      const by = { ArrowUp: 1, ArrowDown: -1 }[key];
      if (by === undefined) return undefined;
      return timeAt((typeof from === "string" ? minutes(from) : NOON) + by);
    },
    keys: ["ArrowUp", "ArrowDown"],
  },
  decorations: ["loading", "error", "required", "description", "no-clear"],
  sides: ["effect", "astryx"],
};
