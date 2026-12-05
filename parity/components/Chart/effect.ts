import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Chart: (h) => h.div.style({ height: "300px" }),
};
