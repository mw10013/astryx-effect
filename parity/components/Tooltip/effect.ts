import { Button } from "#astryx-effect/Button.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Tooltip: (h, node) => {
    const {
      content,
      side,
      align,
      disabled,
      maxWidth,
      hasHoverIndication,
      text,
      button,
    } = node.props;
    return Tooltip(h, {
      content,
      maxWidth,
      hasHoverIndication,
      props: {
        describesTrigger: true,
        ...(side !== undefined && { side }),
        ...(align !== undefined && { align }),
        ...(disabled !== undefined && { disabled }),
      },
      view: (tooltip) =>
        text === undefined
          ? Button(h, { ...button, tooltip: tooltip.trigger })
          : tooltip
              .trigger(h.button)
              .style({
                background: "none",
                border: "none",
                padding: "0",
                font: "inherit",
                color: "inherit",
              })
              .children(text),
    });
  },
};
