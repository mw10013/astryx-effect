import { Section } from "#astryx-effect/Section.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Section: (h, node, render) =>
    Section(h, node.props, node.children.map(render)),
};
