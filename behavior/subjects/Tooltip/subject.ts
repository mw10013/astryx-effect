import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const HELP = "Make it bold";

export const subject: Subject = {
  name: "Tooltip",
  parts: {
    // An icon button named by the tooltip's text, or a button it describes.
    field: [
      { role: "button", name: "Bold" },
      { role: "button", name: HELP },
    ],
  },
  variants: ["describes", "repeats"],
  states: ["empty", "disabled"],
  value: NO_VALUE,
  hover: { text: HELP },
  acts: ["field"],
  decorations: [],
  sides: ["effect"],
};
