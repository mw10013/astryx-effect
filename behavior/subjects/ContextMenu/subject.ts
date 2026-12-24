import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const ITEMS = [
  { value: "rename", label: "Rename" },
  { value: "copy", label: "Duplicate" },
  { value: "trash", label: "Move to Trash" },
] as const;

export const subject: Subject = {
  name: "ContextMenu",
  parts: { field: [{ role: "button", name: "model-001" }] },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  popup: "menu",
  opensOnRightPress: true,
  acts: ["option"],
  roves: {
    names: ITEMS.map(({ label }) => label),
    next: "ArrowDown",
    previous: "ArrowUp",
    loops: "loop",
  },
  decorations: [],
  sides: ["effect"],
};
