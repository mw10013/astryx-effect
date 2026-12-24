import { accepted, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "FileInput",
  parts: {
    field: [
      {
        role: "button",
        name: "Photos",
        pressedOn: [".png", "Choose images"],
      },
    ],
    clear: { role: "button", name: "Clear" },
  },
  variants: ["input", "dropzone"],
  states: ["empty", "value", "disabled"],
  value: {
    sample: ["dusk.png"],
    none: [],
    shownBy: "[data-behavior-names]",
    reads: (shown) => accepted(shown === "" ? [] : shown.split(", ")),
    isUnposted: true,
  },
  files: { good: ["dawn.png", "noon.png"], refused: "notes.txt" },
  decorations: ["error"],
  sides: ["effect"],
};
