import { accepted, type Subject } from "#behavior/trace.ts";

const PHOTOS = ["dusk", "noon", "dawn"] as const;
export const MEDIA = PHOTOS.map((alt) => ({
  src: `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"/>#${alt}`,
  alt,
}));

export const subject: Subject = {
  name: "Lightbox",
  parts: {
    field: [{ role: "button", name: "View photos" }],
    own: {
      close: { role: "button", name: "Close", isInPopup: true, closes: true },
      previous: {
        role: "button",
        name: "Previous",
        isInPopup: true,
        runsOut: true,
      },
      next: { role: "button", name: "Next", isInPopup: true, runsOut: true },
      photo: { role: "image", name: "", isInPopup: true },
    },
  },
  variants: ["plain"],
  states: ["value"],
  value: {
    sample: "1",
    none: "0",
    shownBy: "[data-behavior-index]",
    reads: (shown) => accepted(shown),
    steps: (from, action, { step, before }) => {
      const on = "part" in step ? step.part : before.focus.on;
      const isUse = ["press", "Enter", "Space"].includes(action);
      const by = isUse
        ? { "own:next": 1, "own:previous": -1 }[on]
        : { ArrowRight: 1, ArrowLeft: -1, "pull left": 1, "pull right": -1 }[
            action
          ];
      return by === undefined
        ? undefined
        : String(Math.min(2, Math.max(0, Number(from) + by)));
    },
    keys: ["ArrowRight", "ArrowLeft"],
    isUnposted: true,
  },
  popup: "dialog",
  extra: [
    [
      { do: "press", part: "field" },
      { do: "pull", part: "own:photo", to: "left" },
    ],
    [
      { do: "press", part: "field" },
      { do: "pull", part: "own:photo", to: "right" },
    ],
  ],
  misses: [
    {
      why: "a photo is no control, and the lightbox has no text to select",
      when: ({ step, before }) =>
        (step.do === "drag" && before.layers.at(-1) === "popup") ||
        (step.do === "press" && step.part === "layer") ||
        (step.do === "tab-to" && step.part === "own:photo"),
    },
  ],
  decorations: [],
  sides: ["effect"],
};
