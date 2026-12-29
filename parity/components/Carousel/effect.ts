import { Carousel } from "#astryx-effect/Carousel.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Carousel: (h, node, render) =>
    Carousel(h, {
      ...node.props,
      children: node.children.map((slide, index) => ({
        key: String(index),
        content: render(slide),
      })),
    }),
};
