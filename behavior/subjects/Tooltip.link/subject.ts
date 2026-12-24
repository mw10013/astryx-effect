import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const HELP = "Opens the full guide";

export const subject: Subject = {
  name: "Tooltip.link",
  parts: { field: [{ role: "link", name: "Guide" }] },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  hover: { text: HELP },
  acts: ["field"],
  decorations: [],
  sides: ["effect"],
};
