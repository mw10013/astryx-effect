import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const ITEMS = [
  { title: "Analytics" },
  { title: "Messaging" },
  { title: "Docs", href: "/docs" },
] as const;

export const subject: Subject = {
  name: "TopNavMenu",
  parts: { field: [{ role: "button", name: "Products" }] },
  variants: ["plain"],
  states: ["empty"],
  value: NO_VALUE,
  popup: "menu",
  hover: "popup",
  acts: ["option"],
  roves: {
    names: ITEMS.map(({ title }) => title),
    next: "ArrowDown",
    previous: "ArrowUp",
    loops: "loop",
  },
  decorations: [],
  sides: ["effect"],
};
