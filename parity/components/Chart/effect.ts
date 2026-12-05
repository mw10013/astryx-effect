import { Chart } from "#astryx-effect/Chart.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Chart: (h, node) => Chart(h, { props: node.props }),
};
