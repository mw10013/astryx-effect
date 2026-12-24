import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const CARD = "Ada Lovelace, 1815–1852, mathematician and writer.";

export const subject: Subject = {
  name: "HoverCard",
  parts: { field: [{ role: "link", name: "Ada" }] },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  hover: { text: CARD },
  acts: ["field"],
  decorations: [],
  sides: ["effect"],
};
