import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "Dialog",
  parts: {
    field: [{ role: "button", name: "Rename" }],
    own: {
      close: { role: "button", name: "Close", isInPopup: true, closes: true },
      name: { role: "textbox", name: "New name", isInPopup: true },
      save: { role: "button", name: "Save", isInPopup: true },
    },
  },
  variants: ["dialog", "alert", "phone"],
  states: ["empty"],
  value: NO_VALUE,
  popup: "dialog",
  acts: ["own:save"],
  stayingVariants: ["alert"],
  phoneVariants: ["phone"],
  decorations: [],
  sides: ["effect"],
};
