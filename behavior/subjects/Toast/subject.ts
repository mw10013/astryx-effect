import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const BODY = "Draft saved";

export const subject: Subject = {
  name: "Toast",
  parts: {
    field: [{ role: "button", name: "Save draft" }],
    own: { close: { role: "button", name: "Dismiss", isInPopup: true } },
  },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  notice: { text: BODY },
  pullsClosed: { part: "layer", to: "down" },
  decorations: [],
  sides: ["effect"],
};
