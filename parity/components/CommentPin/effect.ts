import { CommentPin } from "#astryx-effect/CommentPin.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CommentPin: (h, { props }) => CommentPin(h, props),
};
