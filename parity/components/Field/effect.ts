import { Field } from "#astryx-effect/Field.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Field: (h, node, render) => Field(h, node.props, node.children.map(render)),
};
