import type { Glyph } from "./glyph.ts";

/** The plus Astryx draws outside its icon registry, which has none. */
export const PLUS: Glyph = {
  attrs: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    ["path", { d: "M5 12h14" }],
    ["path", { d: "M12 5v14" }],
  ],
};
