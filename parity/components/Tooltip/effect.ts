import { Button } from "#astryx-effect/Button.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Tooltip: (h, node) => {
    const { content, side, align, disabled, maxWidth, button } = node.props;
    return Tooltip(h, {
      content,
      maxWidth,
      props: {
        describesTrigger: true,
        ...(side !== undefined && { side }),
        ...(align !== undefined && { align }),
        ...(disabled !== undefined && { disabled }),
      },
      view: (tooltip) => Button(h, { ...button, tooltip: tooltip.trigger }),
    });
  },
};
