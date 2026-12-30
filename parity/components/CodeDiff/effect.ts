import { CodeDiff } from "#astryx-effect/CodeDiff.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CodeDiff: (h, node) => CodeDiff(h, node.props),
};
