import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Chart } from "astryx-effect/Chart.ts";
import { sequentialChartColors } from "astryx-effect/chartColors.ts";
import { bar } from "astryx-effect/chartMarks.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({
  chart: { padding: spacingVars["--spacing-3"] },
});

const data = [
  { day: "Monday", standard: 12, priority: 20, urgent: 10 },
  { day: "Tuesday", standard: 15, priority: 22, urgent: 12 },
  { day: "Wednesday", standard: 18, priority: 25, urgent: 14 },
  { day: "Thursday", standard: 20, priority: 23, urgent: 12 },
];

export const ChartAxisTitles = <M>(h: Html.H<M>) => {
  const colors = sequentialChartColors("blue", 3);
  return Chart(h, {
    props: {
      data,
      xKey: "day",
      series: [
        bar("standard", { group: "packages", color: colors[2] }),
        bar("priority", { group: "packages", color: colors[1] }),
        bar("urgent", { group: "packages", color: colors[0] }),
      ],
      axes: [{ position: "left" }, { position: "bottom", truncate: 3 }],
      grid: {},
      height: 240,
      bottomAxisTitle: "Dispatch day",
      leftAxisTitle: "Packages",
      legend: true,
      xstyle: styles.chart,
    },
  });
};
