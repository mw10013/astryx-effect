import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "Token",
  parts: {
    field: [{ role: "button", name: "release" }],
    own: { remove: { role: "button", name: "Remove release" } },
  },
  variants: ["plain"],
  states: ["empty", "disabled"],
  value: NO_VALUE,
  acts: ["field", "own:remove"],
  decorations: [],
  sides: ["effect"],
};
