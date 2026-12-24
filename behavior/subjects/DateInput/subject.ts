import { accepted, NOT_TAKEN, STATES, type Subject } from "#behavior/trace.ts";

export const MIN = "2026-11-02";
export const MAX = "2026-12-18";
export const TODAY = "2026-11-16";

const US = /^(?<m>\d{1,2})\/(?<d>\d{1,2})\/(?<y>\d{4})$/u;
const ISO = /^(?<y>\d{4})-(?<m>\d{2})-(?<d>\d{2})$/u;

/** A day from `MIN` to `MAX`, as an American or an ISO date. */
export const readDate = (shown: string) => {
  const text = shown.trim();
  if (text === "") return accepted(null);
  const parts = (US.exec(text) ?? ISO.exec(text))?.groups;
  if (parts === undefined) return NOT_TAKEN;
  const { y = "", m = "", d = "" } = parts;
  const date = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const at = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(at.getTime()) || at.toISOString().slice(0, 10) !== date) {
    return NOT_TAKEN;
  }
  return date < MIN || date > MAX ? NOT_TAKEN : accepted(date);
};

export const subject: Subject = {
  name: "DateInput",
  parts: {
    field: [{ role: "textbox", name: "Start date" }],
    clear: { role: "button", name: "Clear" },
  },
  variants: ["bounded"],
  states: STATES,
  text: {
    is: "value",
    good: "11/20/2026",
    refused: "12/26/2026",
    unreadable: "soon",
  },
  value: { sample: TODAY, none: null, reads: readDate },
  decorations: ["loading", "error"],
  sides: ["effect"],
};
