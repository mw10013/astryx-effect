import { accepted, type Part, type Subject } from "#behavior/trace.ts";

const LOW = "field";
const HIGH: Part = "own:high";

export const subject: Subject = {
  name: "Slider.range",
  parts: {
    field: [{ role: "slider", name: "Minimum value" }],
    own: { high: { role: "slider", name: "Maximum value" } },
  },
  variants: ["plain"],
  states: ["value", "disabled"],
  value: {
    sample: ["2", "8"],
    none: [],
    shownBy: 'input[type="range"]',
    reads: (shown) => accepted(shown.split(", ")),
    steps: (from, action, { step, before }) => {
      const [low = 0, high = 0] = Array.isArray(from) ? from.map(Number) : [];
      const on = "part" in step ? step.part : before.focus.on;
      const [held, min, max] = on === LOW ? [low, 0, high] : [high, low, 10];
      const moved = {
        ArrowUp: held + 1,
        ArrowRight: held + 1,
        ArrowDown: held - 1,
        ArrowLeft: held - 1,
        Home: min,
        End: max,
      }[action];
      if (moved === undefined || (on !== LOW && on !== HIGH)) return undefined;
      const to = Math.min(max, Math.max(min, moved));
      return (on === LOW ? [to, high] : [low, to]).map(String);
    },
    keys: ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Home", "End"],
  },
  extra: ["ArrowRight", "ArrowLeft", "Home", "End"].map((key) => [
    { do: "tab-to", part: HIGH },
    { do: "key", key },
  ]),
  decorations: ["error"],
  sides: ["effect"],
};
