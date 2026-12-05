import { Thumbnail } from "#astryx-effect/Thumbnail.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Thumbnail: (h, node) => Thumbnail(h, node.props),
};
