import { Overlay } from "#astryx-effect/Overlay.ts";
import type { Renderers } from "#parity/effect.ts";

import { base, caption } from "./cases.ts";

export const renderers: Renderers = {
  Overlay: (h, node, render) =>
    Overlay(h, {
      ...node.props,
      children: render(base),
      content: render(caption),
    }),
};
