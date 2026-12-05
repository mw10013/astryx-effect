import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";

import type { ChartSwatchProps } from "#astryx-effect/ChartSwatch.ts";
import type { Case, Node } from "#parity/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChartSwatch: {
      readonly props: ChartSwatchProps;
      readonly children: readonly [];
    };
  }
}

const swatch = (props: ChartSwatchProps): Node => ({
  component: "ChartSwatch",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "chart-swatch-square",
    width: 40,
    node: swatch({ color: dataVars["--color-data-categorical-blue"] }),
  },
  {
    id: "chart-swatch-line",
    width: 40,
    node: swatch({
      color: dataVars["--color-data-categorical-orange"],
      variant: "line",
    }),
  },
  {
    id: "chart-swatch-css-color",
    width: 40,
    node: swatch({ color: "rgb(200, 30, 90)", variant: "square" }),
  },
];
