import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "Drawer",
  parts: {
    field: [{ role: "button", name: "Details" }],
    own: {
      close: { role: "button", name: "Close", isInPopup: true, closes: true },
      name: { role: "textbox", name: "New name", isInPopup: true },
      save: { role: "button", name: "Save", isInPopup: true },
    },
  },
  variants: ["info", "form"],
  states: ["empty"],
  value: NO_VALUE,
  popup: "dialog",
  acts: ["own:save"],
  stayingVariants: ["form"],
  decorations: [],
  extra: [
    [
      { do: "press", part: "field" },
      { do: "press", part: "own:name" },
      { do: "type", text: "Ada" },
      { do: "key", key: "Escape" },
    ],
  ],
  sides: ["effect"],
};
