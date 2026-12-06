import { Button } from "#astryx-effect/Button.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Button: (h, node) => Button(h, node.props),
  ButtonLink: (h, node) => Button(h, node.props),
};
