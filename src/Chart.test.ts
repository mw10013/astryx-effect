import { assert, describe, it } from "@effect/vitest";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as HtmlHydrate from "effect/ui/html/HtmlHydrate";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlScene from "effect/ui/html/testing/HtmlScene";
import * as Positioning from "effect/ui/kit/Positioning";
import * as Locator from "effect/ui/testing/Locator";

import { Chart, ChartEvents, type ChartProps, makeChart } from "./Chart.ts";
import { axisTicks, type ChartAxisProps } from "./ChartAxis.ts";
import { compactNumber, currency, shortDate } from "./chartFormat.ts";
import { hoverColumns, layout } from "./chartLayout.ts";
import {
  area,
  band,
  bar,
  dot,
  errorBar,
  line,
  referenceLine,
} from "./chartMarks.ts";
import { placeTooltipArgs, tooltipText } from "./ChartTooltip.ts";

const styles = stylex.create({
  chart: { minWidth: "300px" },
});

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
  Effect.map(HtmlServer.renderToHtml(Chart, props), ({ html }) => html);

const tags = (html: string, tag: string) =>
  html.match(new RegExp(`<${tag}\\b[^>]*>`, "gu")) ?? [];

const attr = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`, "u").exec(tag)?.[1];

const card = HtmlLocator.role("tooltip");

/** The transparent column where row `index` of series `series` is nearest. */
const column = (props: ChartProps, index: number, series = 0) => {
  const hit = hoverColumns(layout(props, null)).find(
    (each) => each.index === index && each.series === series,
  );
  return Locator.and(
    Locator.attr("fill", "transparent"),
    Locator.attr("x", String(hit?.x0)),
  );
};

/** Acknowledges the card's mount, placed against the hovered point. */
const placed = (s: HtmlScene.Steps<typeof Chart>) => {
  const anchor = s.get(
    Locator.and(Locator.tag("rect"), Locator.attr("fill", "none")),
  );
  return s.expectMount(
    Positioning.TrackPosition(placeTooltipArgs(anchor.attrs?.id ?? "")),
  );
};

describe("Chart on the server, before a width is measured", () => {
  it.effect("gives custom cards the raw x and ordered, formatted values", () =>
    Effect.gen(function* () {
      const Custom = makeChart("TestChart", (h, x, rows) =>
        x === "Feb"
          ? null
          : h.strong.children(
              `${String(x)} ${rows.map((r) => [r.label, r.value, r.text].join("/")).join(", ")}`,
            ),
      );
      const cost = line("cost", {
        label: "Cost",
        formatValue: currency(),
      });
      const revenue = line("revenue");
      const props = {
        ...PROPS,
        series: [revenue, cost],
        tooltip: { series: [cost, revenue] },
      };
      const render = (activeIndex: number) =>
        HtmlServer.renderToHtml(Custom, { ...props, activeIndex });
      assert.include((yield* render(0)).html, "Jan Cost/5/$5, revenue/12/12");
      const hidden = (yield* render(1)).html;
      assert.notInclude(hidden, 'role="tooltip"');
      const disabled = yield* HtmlServer.renderToHtml(Custom, {
        ...props,
        activeIndex: 0,
        tooltip: false,
      });
      assert.notInclude(disabled.html, 'role="tooltip"');
      assert.isAbove(
        tags(hidden, "path").length,
        tags(disabled.html, "path").length,
      );
    }),
  );

  it.effect(
    "is a named image as wide as the plot, the margins outside it",
    () =>
      Effect.gen(function* () {
        const [svg] = tags(yield* serverHtml(PROPS), "svg");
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
      }),
  );

  it.effect(
    "describes both axes and centers the bottom title before measurement",
    () =>
      Effect.gen(function* () {
        const props = {
          ...PROPS,
          subtitle: "Orders received",
          bottomAxisTitle: "Order month",
          leftAxisTitle: "Order count",
        };
        const html = yield* serverHtml(props);
        const [svg] = tags(html, "svg");
        const descriptionIds =
          attr(svg ?? "", "aria-describedby")?.split(" ") ?? [];
        assert.lengthOf(descriptionIds, 3);
        for (const id of descriptionIds) assert.include(html, `id="${id}"`);
        assert.include(html, "Bottom axis: Order month");
        assert.include(html, "Left axis: Order count");
        assert.match(html, /<text[^>]*x="50%"[^>]*>Order month<\/text>/u);
        const baseline = layout(PROPS, null);
        const titled = layout(props, null);
        assert.equal(titled.margin.left - baseline.margin.left, 24);
        assert.equal(titled.margin.bottom - baseline.margin.bottom, 24);
      }),
  );

  it.effect("round-trips a chart's root styles in hydration props", () =>
    Effect.gen(function* () {
      const { state } = yield* HtmlServer.renderToHtml(
        Chart,
        { ...PROPS, xstyle: [styles.chart, false] },
        { includeProps: true },
      );
      const restored = yield* HtmlHydrate.decodeProps(Chart, state);
      assert.deepEqual(restored.xstyle, [styles.chart, false]);
    }),
  );

  it.effect(
    "stretches the grid, marks and axis-line layers over the plot",
    () =>
      Effect.gen(function* () {
        const layers = tags(yield* serverHtml(PROPS), "svg").slice(1);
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
      }),
  );

  it.effect(
    "draws each line from the first-paint layout, in its palette color, at a fixed stroke width",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml(PROPS);
        const expected = layout(PROPS, null).series.map((series) =>
          series._tag === "line" ? series.path : "",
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
      }),
  );

  it.effect("draws a line's dots as round-capped points that stay round", () =>
    Effect.gen(function* () {
      const dots = tags(yield* serverHtml(PROPS), "path").filter((path) =>
        (attr(path, "d") ?? "").endsWith("h0"),
      );
      assert.lengthOf(dots, MONTHS.length);
      for (const dot of dots) {
        assert.strictEqual(attr(dot, "stroke-linecap"), "round");
        assert.strictEqual(attr(dot, "stroke-width"), "6");
      }
    }),
  );

  it.effect("draws the grid lines and the bottom axis line", () =>
    Effect.gen(function* () {
      const lines = tags(yield* serverHtml(PROPS), "line");
      const yTicks = layout(PROPS, null)
        .y.ticks(5)
        .filter((tick) => tick !== 0);
      assert.lengthOf(lines, yTicks.length + 1);
      const axisLine = lines.at(-1) ?? "";
      assert.deepStrictEqual(
        ["x1", "x2", "y1", "y2"].map((name) => attr(axisLine, name)),
        ["0", "1", "244", "244"],
      );
    }),
  );

  it.effect("places each x label at its band's fraction of the plot", () =>
    Effect.gen(function* () {
      const html = yield* serverHtml(PROPS);
      const plot = layout(PROPS, null);
      for (const tick of axisTicks(plot, { position: "bottom" })) {
        assert.include(html, `>${tick.lines.join("")}</text>`);
        assert.include(
          html,
          `transform:translateX(${String(tick.offset * 100)}%)`,
        );
      }
    }),
  );

  it.effect(
    "places a reference line's label by a clamp of the plot's width",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml({
          data: [{ at: 0, value: 0 }],
          xKey: "at",
          xDomain: [0, 10],
          yDomain: [0, 100],
          series: [
            referenceLine({ y: 50, label: "Goal" }),
            referenceLine({ x: 2.5, label: "Goal" }),
          ],
        });
        assert.lengthOf(html.match(/>Goal<\/text>/gu) ?? [], 2);
        const placed = tags(html, "g")
          .map((g) => attr(g, "style"))
          .filter((style) => style?.includes("clamp") === true);
        assert.deepStrictEqual(placed, [
          "transform:translate(clamp(calc(0% + 2px), calc(100% - 40px), calc(100% - 40px)), 115px)",
          "transform:translate(clamp(calc(0% + 2px), calc(25% - 19px), calc(100% - 40px)), 4px)",
        ]);
      }),
  );

  it.effect(
    "caps an error bar with a capWidth by strokeWidth stroke at each end",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml({
          data: [{ at: 5, high: 75, low: 25 }],
          xKey: "at",
          xDomain: [0, 10],
          yDomain: [0, 100],
          series: [errorBar({ high: "high", low: "low", capWidth: 10 })],
        });
        const caps = tags(html, "path").filter((path) =>
          (attr(path, "d") ?? "").startsWith("M0.5,"),
        );
        assert.deepStrictEqual(
          caps.map((cap) => [
            attr(cap, "d"),
            attr(cap, "stroke-width"),
            attr(cap, "vector-effect"),
          ]),
          [
            ["M0.5,60.25v1.5", "10", "non-scaling-stroke"],
            ["M0.5,182.25v1.5", "10", "non-scaling-stroke"],
          ],
        );
        assert.isUndefined(attr(caps[0] ?? "", "stroke-linecap"));
      }),
  );
});

describe("Chart's area, bar and dot marks on the server", () => {
  const marks = (series: ChartProps["series"]): ChartProps => ({
    ...PROPS,
    series,
  });

  it.effect(
    "fills an area under its first-paint path and strokes its top edge at a fixed width",
    () =>
      Effect.gen(function* () {
        const props = marks([area("revenue")]);
        const html = yield* serverHtml(props);
        const [series] = layout(props, null).series;
        const paths = tags(html, "path");
        const fill = paths.find((path) => attr(path, "fill-opacity") === "0.3");
        assert.strictEqual(
          attr(fill ?? "", "d"),
          series?._tag === "area" ? series.area : "",
        );
        assert.strictEqual(
          attr(fill ?? "", "fill"),
          "var(--color-data-categorical-blue)",
        );
        const edge = paths.find((path) => attr(path, "fill") === "none");
        assert.strictEqual(
          attr(edge ?? "", "d"),
          series?._tag === "area" ? series.path : "",
        );
        assert.strictEqual(
          attr(edge ?? "", "vector-effect"),
          "non-scaling-stroke",
        );
      }),
  );

  it.effect(
    "gives each gradient area its own gradient, which its fill names",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml(
          marks([
            area("revenue", { gradient: true }),
            area("cost", { gradient: true }),
          ]),
        );
        const ids = tags(html, "linearGradient").map((tag) => attr(tag, "id"));
        assert.lengthOf(new Set(ids), 2);
        const fills = tags(html, "path").flatMap((path) => {
          const fill = attr(path, "fill") ?? "";
          return fill.startsWith("url(") ? [fill] : [];
        });
        assert.deepStrictEqual(
          fills,
          ids.map((id) => `url(#${id ?? ""})`),
        );
      }),
  );

  it.effect(
    "draws a bar per value, inside the plot's fractions, from zero",
    () =>
      Effect.gen(function* () {
        const props = marks([bar("revenue")]);
        const html = yield* serverHtml(props);
        const plot = layout(props, null);
        const bars = tags(html, "path").filter(
          (path) => attr(path, "fill") === "var(--color-data-categorical-blue)",
        );
        assert.lengthOf(bars, MONTHS.length);
        for (const path of bars) {
          const d = attr(path, "d") ?? "";
          const [x, y] = d.slice(1).split(/[V,]/u).map(Number);
          assert.isTrue((x ?? -1) >= 0 && (x ?? 2) < 1, d);
          assert.strictEqual(y, plot.y.at(0));
        }
      }),
  );

  it.effect(
    "keeps row colors aligned across gaps and falls back to each series palette slot",
    () =>
      Effect.gen(function* () {
        const color = ["red", "green", "blue", "  "];
        const html = yield* serverHtml({
          data: [4, null, 2, 5, 3].map((value, i) => ({
            month: String(i),
            value,
          })),
          xKey: "month",
          series: [bar("value", { color }), dot("value", { color })],
        });
        const paths = tags(html, "path");
        const bars = paths.filter((path) => !attr(path, "d")?.endsWith("h0"));
        const dots = paths.filter((path) => attr(path, "d")?.endsWith("h0"));
        const blue = "var(--color-data-categorical-blue)";
        const orange = "var(--color-data-categorical-orange)";
        assert.deepStrictEqual(
          bars.map((path) => attr(path, "fill")),
          ["red", "blue", blue, blue],
        );
        assert.deepStrictEqual(
          dots.map((path) => attr(path, "stroke")),
          ["red", "blue", orange, orange],
        );
      }),
  );

  it.effect("draws dots as round, translucent points that stay round", () =>
    Effect.gen(function* () {
      const html = yield* serverHtml(marks([dot("revenue", { radius: 5 })]));
      const dots = tags(html, "path").filter((path) =>
        (attr(path, "d") ?? "").endsWith("h0"),
      );
      assert.lengthOf(dots, MONTHS.length);
      for (const point of dots) {
        assert.strictEqual(attr(point, "stroke-width"), "10");
        assert.strictEqual(attr(point, "stroke-linecap"), "round");
        assert.strictEqual(attr(point, "opacity"), "0.8");
        assert.strictEqual(attr(point, "vector-effect"), "non-scaling-stroke");
      }
    }),
  );
});

describe("Chart hover", () => {
  const TOOLTIP: ChartProps = { ...PROPS, tooltip: true };

  it.effect("draws a column per point to hover only with a tooltip", () =>
    Effect.gen(function* () {
      const columns = (html: string) =>
        tags(html, "rect").filter(
          (rect) => attr(rect, "fill") === "transparent",
        );
      assert.lengthOf(
        columns(yield* serverHtml(TOOLTIP)),
        hoverColumns(layout(TOOLTIP, null)).length,
      );
      assert.lengthOf(columns(yield* serverHtml(PROPS)), 0);
    }),
  );

  const expectSizeMounts = (s: HtmlScene.Steps<typeof Chart>) =>
    s
      .expectMount(
        Locator.and(Locator.tag("rect"), Locator.not(Locator.attr("fill"))),
        HtmlMount.Size(),
      )
      .expectMount(
        Locator.make("the chart's root", (root) =>
          Locator.elements(root).slice(0, 1),
        ),
        HtmlMount.Size(),
      );

  it.effect(
    "shows the row the pointer enters, and hides it as the pointer leaves the plot",
    () =>
      Effect.gen(function* () {
        const s = yield* HtmlScene.make(Chart, TOOLTIP);
        expectSizeMounts(s)
          .expect(card)
          .toBeAbsent()
          .fire(column(TOOLTIP, 1), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 1 }))
          .expect(card)
          .toHaveText(/^Feb.*revenue\s*19.*cost\s*9$/su);
        placed(s)
          .fire(column(TOOLTIP, 4), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 4 }))
          .expect(card)
          .toHaveText(/^May/u);
        placed(s)
          .fire(column(TOOLTIP, 4), "pointerleave")
          .emitted(ChartEvents.ChangedActive({ index: null }))
          .expect(card)
          .toBeAbsent();
      }),
  );

  it("announces selected rows in order and skips excluded point picks", () => {
    const revenue = dot("revenue");
    const cost = dot("cost");
    const props = {
      ...PROPS,
      series: [revenue, cost],
      tooltip: { series: [cost, revenue] },
    };
    const plot = layout(props, 600);
    const target = { index: 0, series: 0 } as const;
    assert.strictEqual(
      tooltipText(plot, props, { ...target, mode: "row" }),
      "Jan, cost 5, revenue 12",
    );
    const selected = { ...props, tooltip: { series: [cost] } };
    assert.strictEqual(
      tooltipText(plot, selected, { ...target, mode: "point" }),
      "",
    );
    assert.strictEqual(
      tooltipText(plot, selected, { index: 0, series: 1, mode: "point" }),
      "Jan, cost 5",
    );
  });

  it.effect(
    "shows only the selected mark when two marks read the same key",
    () =>
      Effect.gen(function* () {
        const props: ChartProps = {
          ...PROPS,
          series: [
            bar("revenue"),
            line("revenue", { formatValue: currency("€") }),
          ],
          tooltip: {
            series: [line("revenue", { formatValue: currency("€") })],
          },
        };
        const s = yield* HtmlScene.make(Chart, props);
        expectSizeMounts(s)
          .fire(column(props, 0), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 0 }))
          .expect(card)
          .toHaveText(/^Jan\s*€12$/u);
        placed(s);
      }),
  );

  it.effect(
    "reads a missing value as No data, with one series' value alone",
    () =>
      Effect.gen(function* () {
        const props: ChartProps = {
          ...TOOLTIP,
          data: PROPS.data.map((row, i) =>
            i === 2 ? { ...row, revenue: null } : row,
          ),
          series: [line("revenue")],
        };
        const s = yield* HtmlScene.make(Chart, props);
        expectSizeMounts(s)
          .fire(column(props, 2), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 2 }))
          .expect(card)
          .toHaveText(/^Mar\s*No data$/u);
        placed(s);
      }),
  );
});

describe("Chart's legend, title and data table", () => {
  const MIXED: ChartProps = {
    ...PROPS,
    series: [bar("revenue"), line("cost", { label: "Cost" })],
  };
  const legendAt = (html: string) => html.indexOf('aria-label="Chart legend"');

  it.effect(
    "lists each series' label below the chart, by default and when asked",
    () =>
      Effect.gen(function* () {
        assert.strictEqual(legendAt(yield* serverHtml(MIXED)), -1);
        const html = yield* serverHtml({ ...MIXED, legend: true });
        const list = tags(html, "div").find(
          (div) => attr(div, "role") === "list",
        );
        assert.strictEqual(attr(list ?? "", "aria-label"), "Chart legend");
        assert.lengthOf(
          tags(html, "div").filter((div) => attr(div, "role") === "listitem"),
          2,
        );
        assert.match(html.slice(legendAt(html)), /revenue.*Cost/su);
        assert.isAbove(legendAt(html), html.lastIndexOf("</svg>"));
      }),
  );

  it.effect(
    "puts a top or start legend before the chart, and its own items in place of the series",
    () =>
      Effect.gen(function* () {
        for (const position of ["top", "start"] as const) {
          const html = yield* serverHtml({
            ...MIXED,
            legend: {
              position,
              items: [{ label: "Plan", color: "red", type: "bar" }],
            },
          });
          assert.isBelow(legendAt(html), html.indexOf("<svg"));
          assert.match(html, /Plan/u);
          assert.notMatch(html.slice(legendAt(html)), /Cost<\/span>/u);
        }
      }),
  );

  it.effect(
    "names the image by its title and describes it by the subtitle shown above it",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml({
          ...PROPS,
          title: "Monthly revenue",
          subtitle: "First half",
        });
        const [svg] = tags(html, "svg");
        assert.strictEqual(attr(svg ?? "", "aria-label"), "Monthly revenue");
        const described = attr(svg ?? "", "aria-describedby") ?? "";
        assert.match(
          html,
          new RegExp(`id="${described}"[^>]*><span[^>]*>First half<`, "u"),
        );
        assert.isBelow(html.indexOf("Monthly revenue<"), html.indexOf("<svg"));
      }),
  );

  it.effect(
    "tables the data for assistive technology, each column in its series' format",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml({
          ...PROPS,
          data: [
            { day: "2024-01-05", revenue: 1500, cost: null },
            { day: "2024-01-06", revenue: 980, cost: 2_400_000 },
          ],
          xKey: "day",
          series: [
            bar("revenue", { formatValue: currency() }),
            line("cost", { formatValue: compactNumber }),
            line("revenue"),
          ],
          formatXValue: shortDate,
        });
        const table = html.slice(html.indexOf("<table"));
        assert.match(
          table,
          /<caption>Chart of revenue, cost, and revenue by day data<\/caption>/u,
        );
        const cells = [
          ...table.matchAll(/<t[hd]\b[^>]*>(?<text>[^<]*)</gu),
        ].map((match) => match.groups?.text);
        assert.deepStrictEqual(cells, [
          "day",
          "revenue",
          "cost",
          "Jan 5",
          "$1.5K",
          "No data",
          "Jan 6",
          "$980",
          "2.4M",
        ]);
      }),
  );

  it.effect("leaves the table out above 100 values", () =>
    Effect.gen(function* () {
      const rows = Array.from({ length: 51 }, (_, i) => ({
        month: String(i),
        revenue: i,
        cost: i,
      }));
      assert.notInclude(yield* serverHtml({ ...PROPS, data: rows }), "<table");
      assert.include(
        yield* serverHtml({ ...PROPS, data: rows.slice(0, 50) }),
        "<table",
      );
    }),
  );

  it.effect(
    "heads the tooltip with the formatted x and each formatted value",
    () =>
      Effect.gen(function* () {
        const props: ChartProps = {
          data: [
            { day: "2024-03-01", revenue: 1500 },
            { day: "2024-03-02", revenue: 2300 },
          ],
          xKey: "day",
          series: [line("revenue", { formatValue: currency("€") })],
          formatXValue: shortDate,
          tooltip: true,
        };
        const s = yield* HtmlScene.make(Chart, props);
        s.expectMount(HtmlMount.Size())
          .fire(column(props, 1), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 1 }))
          .expect(card)
          .toHaveText(/^Mar 2\s*€2\.3K$/u);
        placed(s);
      }),
  );
});

describe("Chart's utility marks", () => {
  const RANGES: ChartProps = {
    data: [
      { day: "Mon", price: 12, low: 9, high: 15 },
      { day: "Tue", price: 19, low: 14, high: 23 },
    ],
    xKey: "day",
    series: [
      band({ upper: "high", lower: "low", series: "price" }),
      line("price", { label: "Price" }),
      errorBar({ high: "high", low: "low" }),
      referenceLine({ y: 15, label: "Average" }),
    ],
    legend: true,
  };

  it.effect(
    "leaves them out of the image's name, the data table and the legend",
    () =>
      Effect.gen(function* () {
        const html = yield* serverHtml(RANGES);
        const [svg] = tags(html, "svg");
        assert.strictEqual(
          attr(svg ?? "", "aria-label"),
          "Chart of Price by day",
        );
        const table = html.slice(html.indexOf("<table"));
        assert.deepStrictEqual(
          [...table.matchAll(/<th scope="col"[^>]*>(?<text>[^<]*)</gu)].map(
            (match) => match.groups?.text,
          ),
          ["day", "price"],
        );
        assert.lengthOf(
          tags(html, "div").filter((div) => attr(div, "role") === "listitem"),
          1,
        );
      }),
  );

  it.effect(
    "shows the one series' value alone when the hovered point is a band's",
    () =>
      Effect.gen(function* () {
        const props: ChartProps = { ...RANGES, tooltip: true };
        const s = yield* HtmlScene.make(Chart, props);
        s.expectMount(HtmlMount.Size())
          .fire(column(props, 0), "pointerenter")
          .emitted(ChartEvents.ChangedActive({ index: 0 }))
          .expect(card)
          .toHaveText(/^Mon\s*12$/u);
        placed(s);
      }),
  );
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

  it("thins number labels to the measured width", () => {
    const plot = layout(
      { data: [{ x: 0 }, { x: 1_000_000 }], xKey: "x", series: [] },
      260,
    );
    const labels = axisTicks(plot, { position: "bottom", tickCount: 10 });
    assert.deepStrictEqual(
      labels.map((tick) => tick.lines),
      [["0"], ["1000000"]],
    );
  });

  const plotted = (names: readonly string[], width: number) =>
    layout(
      {
        data: names.map((name) => ({ name })),
        xKey: "name",
        series: [],
        axes: [BOTTOM],
      },
      width,
    );
  const BOTTOM: ChartAxisProps = { position: "bottom" };

  it("wraps crowded category labels, and takes the room from the plot", () => {
    const plot = plotted(["North America", "Western Europe"], 220);
    assert.deepStrictEqual(
      axisTicks(plot, BOTTOM).map((tick) => tick.lines),
      [
        ["North", "America"],
        ["Western", "Europe"],
      ],
    );
    assert.isTrue(
      axisTicks(plot, BOTTOM).every((tick) => tick.tooltip === undefined),
    );
    assert.strictEqual(plot.margin.bottom, 44);
    assert.strictEqual(plot.plotHeight, 232);
  });

  it("keeps the entire category when the measured axis shortens it", () => {
    const names = [
      "Northwestern territories and surrounding islands",
      "Western Europe",
    ];
    const ticks = axisTicks(plotted(names, 220), BOTTOM);
    assert.equal(ticks[0]?.tooltip, names[0]);
    assert.isUndefined(ticks[1]?.tooltip);
  });

  it("turns labels that would keep too little text, and thins them last", () => {
    const days = Array.from({ length: 30 }, (_, i) => `Day ${String(i + 1)}`);
    const wide = plotted(days, 800);
    assert.lengthOf(axisTicks(wide, BOTTOM), 30);
    const narrow = plotted(days, 377);
    assert.strictEqual(narrow.labelPlans.get(BOTTOM)?.angleDegrees, 90);
    assert.deepStrictEqual(
      axisTicks(narrow, BOTTOM).map((tick) => tick.lines[0]),
      [...days.filter((_, i) => i % 2 === 0 && i < 28), "Day 30"],
    );
  });

  it("starts the left labels at the title, unless the caller sets the inset", () => {
    const aligned = (margin?: ChartProps["margin"]) =>
      layout({ ...PROPS, margin, alignsLabelsWithHeading: true }, 600, {
        metrics: { fontSize: 12, lineHeight: 20 },
        leftAxisWidth: 15.5,
      }).margin.left;
    assert.strictEqual(aligned(), 15.5);
    assert.strictEqual(aligned({ left: 60 }), 60);
  });

  it("keeps every label before the width is measured", () => {
    assert.lengthOf(axisTicks(layout(DAYS, null), { position: "bottom" }), 30);
  });

  it("thins to maxTicks and cuts labels with an ellipsis", () => {
    const labels = axisTicks(layout(DAYS, null), {
      position: "bottom",
      maxTicks: 4,
      truncate: 4,
    }).map((tick) => tick.lines.join(""));
    assert.deepStrictEqual(labels, ["Day …", "Day …", "Day …", "Day …"]);
  });

  it("writes each label in formatTick's format, then cuts it", () => {
    const labels = (
      formatTick: ChartAxisProps["formatTick"],
      truncate?: number,
    ) =>
      axisTicks(layout(PROPS, null), {
        position: "left",
        formatTick,
        truncate,
      }).map((tick) => tick.lines.join(""));
    assert.deepStrictEqual(labels(currency()), [
      "$5",
      "$10",
      "$15",
      "$20",
      "$25",
      "$30",
    ]);
    assert.deepStrictEqual(labels(currency(), 2).slice(-2), ["$2…", "$3…"]);
  });
});
