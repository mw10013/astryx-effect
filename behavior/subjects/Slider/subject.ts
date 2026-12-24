import { accepted, type Subject } from "#behavior/trace.ts";

const clamp = (value: number) => String(Math.min(10, Math.max(0, value)));

export const subject: Subject = {
  name: "Slider",
  parts: { field: [{ role: "slider", name: "Volume" }] },
  variants: ["plain"],
  states: ["value", "disabled"],
  value: {
    sample: "4",
    none: null,
    reads: (shown) => accepted(shown),
    steps: (from, action) => {
      const by = {
        ArrowUp: 1,
        ArrowRight: 1,
        ArrowDown: -1,
        ArrowLeft: -1,
        Home: -10,
        End: 10,
        "pull right": 10,
        "pull left": -10,
      }[action];
      return by === undefined ? undefined : clamp(Number(from) + by);
    },
    keys: ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Home", "End"],
  },
  extra: [
    [{ do: "pull", part: "field", to: "right" }],
    [{ do: "pull", part: "field", to: "left" }],
  ],
  decorations: ["error"],
  sides: ["effect"],
};
