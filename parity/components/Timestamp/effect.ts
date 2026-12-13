import { Timestamp } from "#astryx-effect/Timestamp.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  // Every case's value is an instant, so the timestamp draws.
  Timestamp: (h, node) => Timestamp(h, node.props) ?? h.span,
};
