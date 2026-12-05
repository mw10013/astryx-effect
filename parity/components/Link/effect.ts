import { Link } from "#astryx-effect/Link.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Link: (h, node, render) => Link(h, node.props, node.children.map(render)),
};
