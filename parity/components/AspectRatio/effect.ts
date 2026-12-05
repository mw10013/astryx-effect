import { AspectRatio } from "#astryx-effect/AspectRatio.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  AspectRatio: (h, node, render) =>
    AspectRatio(h, node.props, node.children.map(render)),
  AspectRatioImage: (h, node) =>
    h.img.attr("src", node.props.src).attr("alt", node.props.alt),
};
