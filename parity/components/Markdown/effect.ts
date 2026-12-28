import { Markdown } from "#astryx-effect/Markdown.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Markdown: (h, { props: { hasSpanCode: _, ...props } }) => Markdown(h, props),
};
