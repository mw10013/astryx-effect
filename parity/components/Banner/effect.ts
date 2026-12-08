import { Banner } from "#astryx-effect/Banner.ts";
import { Button } from "#astryx-effect/Button.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Banner: (h, node, render) => {
    const { endContent, icon, ...props } = node.props;
    return Banner(h, {
      ...props,
      ...(icon !== undefined && { icon: h.span.children(icon) }),
      endContent: endContent?.map((button) => Button(h, button)),
      children: node.children.map(render),
    });
  },
};
