import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const ACTIONS = ["Copy", "Move", "Trash"] as const;

export const subject: Subject = {
  name: "Toolbar",
  parts: {
    field: [{ role: "button", name: "Copy" }],
    own: {
      Move: { role: "button", name: "Move" },
      Trash: { role: "button", name: "Trash" },
    },
  },
  variants: ["plain"],
  states: ["empty", "disabled"],
  value: NO_VALUE,
  acts: ["field", "own:Move", "own:Trash"],
  roves: {
    names: ACTIONS,
    next: "ArrowRight",
    previous: "ArrowLeft",
    loops: true,
  },
  misses: [
    {
      why: "a toolbar is one Tab stop, and arrow keys reach the rest",
      when: ({ step }) => step.do === "tab-to" && step.part !== "field",
    },
  ],
  decorations: [],
  sides: ["effect"],
};
