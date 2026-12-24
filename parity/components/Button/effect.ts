import { Button } from "#astryx-effect/Button.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Button: (h, node) => Button(h, node.props),
  ButtonLink: (h, node) => Button(h, node.props),
  ButtonTooltip: (h, { props: { tooltip, button } }) =>
    Tooltip(h, {
      content: tooltip,
      props: { describesTrigger: true },
      view: ({ trigger }) => Button(h, { ...button, tooltip: trigger }),
    }),
};
