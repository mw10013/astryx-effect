import { ClickableCard } from "#astryx-effect/ClickableCard.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ClickableCard: (h, node, render) =>
    ClickableCard(h, node.props, node.children.map(render)),
};
