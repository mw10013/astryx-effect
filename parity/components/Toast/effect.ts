import { Button } from "#astryx-effect/Button.ts";
import { Toast } from "#astryx-effect/Toast.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Toast: (h, node) => {
    const { endContent, ...props } = node.props;
    return Toast(h, {
      ...props,
      endContent: endContent?.map((button) => Button(h, button)),
    });
  },
};
