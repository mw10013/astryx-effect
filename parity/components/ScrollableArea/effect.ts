import { ScrollableArea } from "#astryx-effect/ScrollableArea.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ScrollableArea: (h, node, render) =>
    ScrollableArea(h, node.props, node.children.map(render)),
  ScrollableAreaLines: (h, { props: { count, nowrap } }) =>
    h.div.children(
      Array.from({ length: count }, (_, index) =>
        h.p
          .style({
            margin: "0",
            ...(nowrap === true ? { whiteSpace: "nowrap" } : {}),
          })
          .children(
            `Line ${String(index + 1)}: a deploy finished on the staging stage`,
          ),
      ),
    ),
};
