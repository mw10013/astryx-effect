import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";

import { CATEGORICAL } from "#astryx-effect/chartColors.ts";
import {
  ChartLegendAlignment,
  type ChartLegendItem,
  ChartLegendPosition,
  type ChartLegendProps,
} from "#astryx-effect/ChartLegend.ts";
import type { Case, Node } from "#parity/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChartLegend: {
      readonly props: ChartLegendProps;
      readonly children: readonly [];
    };
  }
}

const legend = (props: ChartLegendProps): Node => ({
  component: "ChartLegend",
  props,
  children: [],
});

const ITEMS: readonly ChartLegendItem[] = [
  {
    label: "Revenue",
    color: dataVars["--color-data-categorical-blue"],
    type: "bar",
  },
  {
    label: "Cost",
    color: dataVars["--color-data-categorical-orange"],
    type: "line",
  },
  { label: "Margin", color: dataVars["--color-data-categorical-purple"] },
];

const MANY: readonly ChartLegendItem[] = CATEGORICAL.slice(0, 8).map(
  (color, i) => ({
    label: `Region ${String(i + 1)}`,
    color,
    type: i % 2 === 0 ? "bar" : "area",
  }),
);

export const cases: readonly Case[] = [
  { id: "chart-legend-alone-row", width: 400, node: legend({ items: ITEMS }) },
  {
    id: "chart-legend-alone-wrap-center",
    width: 240,
    node: legend({ items: MANY, alignment: "center" }),
  },
  {
    id: "chart-legend-alone-column-end",
    width: 200,
    node: legend({ items: ITEMS, position: "end", alignment: "end" }),
  },
  // Each position with each alignment, in a box wider than the legend.
  ...ChartLegendPosition.literals.flatMap((position) =>
    ChartLegendAlignment.literals.map((alignment) => ({
      id: `chart-legend-alone-${position}-${alignment}`,
      width: 400,
      node: legend({ items: ITEMS, position, alignment }),
    })),
  ),
];
