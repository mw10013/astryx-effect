import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const HELP = "Editors can change the SKU.";

export const subject: Subject = {
  name: "InfoTip",
  parts: { field: [{ role: "button", name: "About the SKU" }] },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  hover: { text: HELP, pins: true },
  decorations: [],
  sides: ["effect"],
};
