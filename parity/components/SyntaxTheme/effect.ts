import { SyntaxTheme } from "#astryx-effect/SyntaxTheme.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SyntaxTheme: (h, { props, children }, render) =>
    SyntaxTheme(h, {
      ...props,
      view: () => render(children[0]),
    }),
};
