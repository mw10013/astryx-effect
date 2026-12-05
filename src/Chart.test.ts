import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlServer from "effect/ui/html/HtmlServer";

import { Chart, type ChartProps } from "./Chart.ts";
import { axisTicks } from "./ChartAxis.ts";
import { layout } from "./chartLayout.ts";
import { line } from "./chartMarks.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const PROPS: ChartProps = {
  data: MONTHS.map((month, i) => ({
    month,
    revenue: [12, 19, 7, 23, 15, 30][i] ?? 0,
    cost: [5, 9, 14, 6, 11, 8][i] ?? 0,
  })),
  xKey: "month",
  series: [line("revenue"), line("cost", { dots: true })],
  grid: {},
  axes: [{ position: "bottom" }, { position: "left" }],
};

const serverHtml = (props: ChartProps) =>
  Effect.runPromise(HtmlServer.renderToHtml(Chart, props)).then(
    ({ html }) => html,
  );

const tags = (html: string, tag: string) =>
  html.match(new RegExp(`<${tag}\\b[^>]*>`, "gu")) ?? [];

const attr = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`, "u").exec(tag)?.[1];

describe("Chart on the server, before a width is measured", () => {
  it("is a named image as wide as the plot, the margins outside it", async () => {
    const [svg] = tags(await serverHtml(PROPS), "svg");
    assert.strictEqual(attr(svg ?? "", "role"), "img");
    assert.strictEqual(
      attr(svg ?? "", "aria-label"),
      "Chart of revenue and cost by month",
    );
    assert.strictEqual(attr(svg ?? "", "height"), "300");
    assert.match(
      attr(svg ?? "", "style") ?? "",
      /width:calc\(100% - 72px\);margin-left:48px;overflow:visible/u,
    );
  });

  it("stretches the grid, marks and axis-line layers over the plot", async () => {
    const layers = tags(await serverHtml(PROPS), "svg").slice(1);
    assert.lengthOf(layers, 3);
    for (const layer of layers) {
      assert.strictEqual(attr(layer, "viewBox"), "0 0 1 244");
      assert.strictEqual(attr(layer, "width"), "100%");
      assert.strictEqual(attr(layer, "preserveAspectRatio"), "none");
    }
    assert.deepStrictEqual(
      layers.map((layer) => attr(layer, "overflow")),
      ["visible", "hidden", "visible"],
    );
  });

  it("draws each line from the first-paint layout, in its palette color, at a fixed stroke width", async () => {
    const html = await serverHtml(PROPS);
    const expected = layout(PROPS, null).series.map((series) =>
      "path" in series ? series.path : "",
    );
    const lines = tags(html, "path").filter(
      (path) => attr(path, "fill") === "none",
    );
    assert.deepStrictEqual(
      lines.map((path) => attr(path, "d")),
      expected,
    );
    assert.deepStrictEqual(
      lines.map((path) => attr(path, "stroke")),
      [
        "var(--color-data-categorical-blue)",
        "var(--color-data-categorical-orange)",
      ],
    );
    for (const path of lines)
      assert.strictEqual(attr(path, "vector-effect"), "non-scaling-stroke");
  });

  it("draws a line's dots as round-capped points that stay round", async () => {
    const dots = tags(await serverHtml(PROPS), "path").filter((path) =>
      (attr(path, "d") ?? "").endsWith("h0"),
    );
    assert.lengthOf(dots, MONTHS.length);
    for (const dot of dots) {
      assert.strictEqual(attr(dot, "stroke-linecap"), "round");
      assert.strictEqual(attr(dot, "stroke-width"), "6");
    }
  });

  it("draws the grid lines and the bottom axis line", async () => {
    const lines = tags(await serverHtml(PROPS), "line");
    const yTicks = layout(PROPS, null)
      .y.ticks(5)
      .filter((tick) => tick !== 0);
    assert.lengthOf(lines, yTicks.length + 1);
    const axisLine = lines.at(-1) ?? "";
    assert.deepStrictEqual(
      ["x1", "x2", "y1", "y2"].map((name) => attr(axisLine, name)),
      ["0", "1", "244", "244"],
    );
  });

  it("places each x label at its band's fraction of the plot", async () => {
    const html = await serverHtml(PROPS);
    const plot = layout(PROPS, null);
    for (const tick of axisTicks(plot, { position: "bottom" })) {
      assert.include(html, `>${tick.label}</text>`);
      assert.include(
        html,
        `transform:translateX(${String(tick.offset * 100)}%)`,
      );
    }
  });
});

describe("ChartAxis ticks", () => {
  const DAYS: ChartProps = {
    data: Array.from({ length: 30 }, (_, i) => ({
      day: `Day ${String(i + 1)}`,
      value: i,
    })),
    xKey: "day",
    series: [line("value")],
  };

  it("thins labels to the measured width, keeping the first and last", () => {
    const labels = axisTicks(layout(DAYS, 377), { position: "bottom" }).map(
      (tick) => tick.label,
    );
    assert.deepStrictEqual(labels, [
      "Day 1",
      "Day 7",
      "Day 13",
      "Day 19",
      "Day 30",
    ]);
  });

  it("keeps every label before the width is measured", () => {
    assert.lengthOf(axisTicks(layout(DAYS, null), { position: "bottom" }), 30);
  });

  it("thins to maxTicks and cuts labels with an ellipsis", () => {
    const labels = axisTicks(layout(DAYS, null), {
      position: "bottom",
      maxTicks: 4,
      truncate: 4,
    }).map((tick) => tick.label);
    assert.deepStrictEqual(labels, ["Day …", "Day …", "Day …", "Day …"]);
  });
});
