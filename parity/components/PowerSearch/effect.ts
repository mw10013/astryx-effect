import { PowerSearch } from "#astryx-effect/PowerSearch.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  PowerSearch: (h, { props }) => PowerSearch(h, props),
};
