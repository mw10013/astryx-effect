import { Spinner } from "#astryx-effect/Spinner.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Spinner: (h, node) => Spinner(h, node.props),
};
