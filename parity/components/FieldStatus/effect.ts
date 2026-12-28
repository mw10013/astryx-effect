import { FieldStatus } from "#astryx-effect/FieldStatus.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  FieldStatus: (h, node) => FieldStatus(h, node.props),
};
