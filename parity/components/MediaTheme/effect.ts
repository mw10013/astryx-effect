import { MediaTheme } from "#astryx-effect/MediaTheme.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  MediaTheme: (h, { props: { surface, ...props }, children }, render) =>
    h.div.style({ background: surface, padding: "16px" }).children(
      MediaTheme(h, {
        ...props,
        view: () => render(children[0]),
      }),
    ),
};
