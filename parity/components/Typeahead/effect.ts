import { Typeahead } from "#astryx-effect/Typeahead.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Typeahead: (h, node) => Typeahead(h, node.props),
};
