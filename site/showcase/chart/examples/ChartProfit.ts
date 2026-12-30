import { makeChart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const ProfitChart = makeChart("ProfitChart", (h, month, [revenue, cost]) => {
  if (typeof revenue?.value !== "number" || typeof cost?.value !== "number")
    return null;
  return Text(h, { weight: "semibold" }).children(
    `${String(month)} profit: $${String(revenue.value - cost.value)}`,
  );
});

export const ChartProfit = <M>(h: Html.H<M>) =>
  ProfitChart(h, {
    props: {
      data: [
        { month: "Jan", revenue: 42, cost: 28 },
        { month: "Feb", revenue: 48, cost: 30 },
        { month: "Mar", revenue: 45, cost: 34 },
      ],
      xKey: "month",
      series: [line("revenue"), line("cost")],
      axes: [{ position: "bottom" }, { position: "left" }],
      tooltip: true,
    },
  });
