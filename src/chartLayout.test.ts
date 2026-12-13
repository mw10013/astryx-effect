import { assert, describe, it } from "@effect/vitest";

import { CATEGORICAL, DEFAULT_SERIES_COLOR } from "./chartColors.ts";
import {
  badgeX,
  type ChartRow,
  chartTargets,
  hoverColumns,
  isPointMode,
  type Layout,
  layout,
  type LayoutInput,
  pointCells,
  type SeriesLayout,
} from "./chartLayout.ts";
import {
  area,
  band,
  bar,
  dot,
  errorBar,
  line,
  referenceLine,
} from "./chartMarks.ts";

// Expected values are Astryx's charts 0.7.24-canary.ge73b067 `computeLayout`'s
// for the same input, in a 600 px chart with the default margins: a 528 x 244
// plot.
const WIDTH = 600;
const MONTHS: readonly ChartRow[] = [
  { month: "Jan", a: 12, b: 5, c: -4 },
  { month: "Feb", a: 19, b: 9, c: 3 },
  { month: "Mar", a: 7, b: 14, c: -8 },
  { month: "Apr", a: 23, b: 6, c: 6 },
];

const run = (input: Partial<LayoutInput>, width: number | null = WIDTH) =>
  layout({ data: MONTHS, xKey: "month", series: [line("a")], ...input }, width);

const points = (result: Layout, index = 0) =>
  (result.series[index]?.points ?? []).map(({ x, y, y0 }) => [x, y, y0]);

const RANGES: readonly ChartRow[] = MONTHS.map((row, i) => ({
  ...row,
  hi: [15, 22, 30, 25][i] ?? 0,
  lo: [9, 16, -2, 21][i] ?? 0,
}));

const hasTag = <Tag extends SeriesLayout["_tag"]>(
  series: SeriesLayout | undefined,
  tag: Tag,
): series is Extract<SeriesLayout, { readonly _tag: Tag }> =>
  series?._tag === tag;

const seriesOf = <Tag extends SeriesLayout["_tag"]>(
  result: Layout,
  index: number,
  tag: Tag,
) => {
  const series = result.series[index];
  if (!hasTag(series, tag))
    throw new Error(`series ${String(index)} is no ${tag}`);
  return series;
};

const barOf = (result: Layout, index: number) => {
  const series = result.series[index];
  if (series?._tag !== "bar")
    throw new Error(`series ${String(index)} is no bar`);
  return series;
};

describe("chartLayout", () => {
  describe("y domain", () => {
    it("pads a line-only chart by 8% of its range, then rounds to nice ticks", () => {
      assert.deepStrictEqual(run({}).y.domain, [4, 26]);
    });

    it("starts bars and areas at zero", () => {
      assert.deepStrictEqual(run({ series: [bar("a")] }).y.domain, [0, 24]);
      assert.deepStrictEqual(run({ series: [area("a")] }).y.domain, [0, 24]);
    });

    it("centers zero for yBaseline zero", () => {
      assert.deepStrictEqual(run({ yBaseline: "zero" }).y.domain, [-25, 25]);
    });

    it("fits the data for yBaseline data", () => {
      assert.deepStrictEqual(run({ yBaseline: "data" }).y.domain, [6, 24]);
    });

    it("takes an explicit yDomain as given, without nice rounding", () => {
      const result = run({ yDomain: [0, 33] });
      assert.deepStrictEqual(result.y.domain, [0, 33]);
      assert.strictEqual(result.y.at(33), 0);
      assert.strictEqual(result.y.at(0), 244);
    });

    it("ignores a yDomain that is not finite", () => {
      assert.deepStrictEqual(
        run({ yDomain: [0, Number.NaN] }).y.domain,
        [4, 26],
      );
    });
  });

  describe("degenerate extents", () => {
    it("falls back to 0 to 1 with no data", () => {
      assert.deepStrictEqual(run({ data: [] }).y.domain, [-0.1, 1.1]);
    });

    it("widens a single value by half of it", () => {
      const result = run({ data: [{ month: 5, a: 8 }] });
      assert.deepStrictEqual(result.y.domain, [3, 13]);
      assert.deepStrictEqual(result.x.domain, [2.5, 7.5]);
      assert.deepStrictEqual(points(result), [[264, 122, 317.2]]);
    });

    it("widens an all-zero series by one", () => {
      const result = run({
        data: [
          { month: 1, a: 0 },
          { month: 2, a: 0 },
        ],
      });
      assert.deepStrictEqual(result.y.domain, [-1.2, 1.2]);
    });

    it("keeps an explicit xDomain with no data", () => {
      const result = run({ data: [], xDomain: [0, 10] });
      assert.strictEqual(result.x._tag, "linear");
      assert.deepStrictEqual(result.x.domain, [0, 10]);
    });

    it("leaves a gap where a value is missing or not a number", () => {
      const result = run({
        data: [
          { month: 1, a: 3 },
          { month: 4, a: null },
          { month: 9, a: 9 },
        ],
        series: [line("a", { dots: true })],
      });
      const [first, gap, last] = points(result);
      assert.deepStrictEqual(
        first,
        [3, 226.57142857142858, 331.14285714285717],
      );
      assert.isTrue(Number.isNaN(gap?.[1]));
      assert.deepStrictEqual(
        last,
        [525, 17.42857142857142, 331.14285714285717],
      );
    });
  });

  describe("x scale", () => {
    it("puts each category in a band with 20% padding", () => {
      const { x } = run({});
      assert.strictEqual(x._tag, "band");
      assert.deepStrictEqual(x.domain, ["Jan", "Feb", "Mar", "Apr"]);
      assert.strictEqual(x._tag === "band" && x.step, 125.71428571428571);
      assert.strictEqual(x._tag === "band" && x.bandwidth, 100.57142857142857);
    });

    it("draws a line at each band's center", () => {
      assert.deepStrictEqual(points(run({})), [
        [75.42857142857144, 155.27272727272728, 288.3636363636364],
        [201.14285714285717, 77.63636363636365, 288.3636363636364],
        [326.85714285714283, 210.72727272727272, 288.3636363636364],
        [452.57142857142856, 33.27272727272727, 288.3636363636364],
      ]);
    });

    it("insets a linear range by a line's dot radius", () => {
      const { x } = run({
        data: [
          { month: 1, a: 3 },
          { month: 9, a: 9 },
        ],
        series: [line("a", { dots: true })],
      });
      assert.deepStrictEqual(x._tag === "linear" && x.range, [3, 525]);
    });

    it("gives a missing or blank x no place on a linear scale", () => {
      const result = run({
        data: [
          { month: null, a: 3 },
          { month: "", a: 4 },
          { month: " ", a: 5 },
          { month: 5, a: 6 },
        ],
        xDomain: [0, 10],
      });
      assert.deepStrictEqual(
        points(result).map(([x]) => Number.isNaN(x)),
        [true, true, true, false],
      );
    });
  });

  describe("stacking and grouping", () => {
    it("stacks each layer on the one below, a negative one downward", () => {
      const result = run({
        series: [bar("a", { stack: "s" }), bar("c", { stack: "s" })],
      });
      assert.deepStrictEqual(result.y.domain, [-5, 30]);
      assert.deepStrictEqual(points(result, 1), [
        [75.42857142857144, 153.37142857142857, 125.48571428571427],
        [201.14285714285717, 55.771428571428565, 76.68571428571428],
        [326.85714285714283, 216.1142857142857, 160.34285714285716],
        [452.57142857142856, 6.971428571428573, 48.79999999999999],
      ]);
      assert.isFalse(barOf(result, 0).isTopOfStack);
      assert.isTrue(barOf(result, 1).isTopOfStack);
    });

    it("stacks areas from zero", () => {
      const result = run({
        data: MONTHS.slice(0, 2),
        series: [area("a", { stack: "s" }), area("b", { stack: "s" })],
      });
      assert.deepStrictEqual(result.y.domain, [0, 28]);
      assert.deepStrictEqual(points(result, 1), [
        [144.00000000000003, 95.85714285714288, 139.42857142857142],
        [384, 0, 78.42857142857142],
      ]);
    });

    it("splits a band between a group's bars with 5% gutters", () => {
      const result = run({
        series: [bar("a", { group: "g" }), bar("b", { group: "g" })],
      });
      assert.strictEqual(barOf(result, 0).barWidth, 47.77142857142857);
      assert.strictEqual(points(result, 0)[0]?.[0], 49.02857142857145);
      assert.strictEqual(points(result, 1)[0]?.[0], 101.82857142857145);
    });
  });

  describe("bars", () => {
    const bars = (input: Partial<LayoutInput>, index = 0) =>
      barOf(run(input), index).bars;

    it("grows each bar from zero and rounds the two corners away from it", () => {
      const result = run({ series: [bar("c")] });
      const { barWidth, points: at } = barOf(result, 0);
      const [jan, feb] = bars({ series: [bar("c")] });
      const left = (i: number) => (at[i]?.x ?? 0) - barWidth / 2;
      const zero = result.y.at(0);
      // Feb is 3, so the bar rises from zero and its top corners curve.
      assert.isTrue(feb?.d.startsWith(`M${String(left(1))},${String(zero)}V`));
      assert.include(feb?.d, `Q${String(left(1))},${String(at[1]?.y)} `);
      // Jan is -4, so it hangs from zero and its bottom corners curve.
      assert.isTrue(jan?.d.startsWith(`M${String(left(0))},${String(zero)}V`));
      assert.include(jan?.d, `Q${String(left(0))},${String(at[0]?.y)} `);
    });

    it("rounds only the top layer of a stack, and nothing with radius 0", () => {
      const stacked = {
        series: [bar("a", { stack: "s" }), bar("b", { stack: "s" })],
      };
      for (const { d } of bars(stacked, 0)) assert.notInclude(d, "Q");
      for (const { d } of bars(stacked, 1)) assert.include(d, "Q");
      for (const { d } of bars({ series: [bar("a", { radius: 0 })] }))
        assert.notInclude(d, "Q");
    });

    it("skips a row with no value, and draws none on a linear x", () => {
      const gap = MONTHS.map((row, i) => (i === 1 ? { ...row, a: null } : row));
      assert.deepStrictEqual(
        bars({ data: gap, series: [bar("a")] }).map((path) => path.index),
        [0, 2, 3],
      );
      assert.lengthOf(
        bars({
          data: [
            { month: 1, a: 3 },
            { month: 2, a: 5 },
          ],
          series: [bar("a")],
        }),
        0,
      );
    });
  });

  describe("hover columns", () => {
    /** The point Astryx picks for a pointer at `x`: the nearest, first on a tie. */
    const nearestAt = (result: Layout, x: number) => {
      let best: { index: number; series: number } | undefined;
      let distance = Number.POSITIVE_INFINITY;
      result.series.forEach((series, s) => {
        series.points.forEach((point, index) => {
          if (Math.abs(point.x - x) < distance) {
            distance = Math.abs(point.x - x);
            best = { index, series: s };
          }
        });
      });
      return best;
    };

    const columnAt = (result: Layout, x: number) => {
      const column = hoverColumns(result).find(
        (each) => x >= each.x0 && x < each.x1,
      );
      return column && { index: column.index, series: column.series };
    };

    it("picks, at every x, the point nearest the pointer across all series", () => {
      for (const series of [
        [line("a"), line("b")],
        [bar("a", { group: "g" }), bar("b", { group: "g" }), line("c")],
        [dot("a"), dot("b")],
      ]) {
        const result = run({ series });
        for (let x = 0; x < result.plotWidth; x += 3.7)
          assert.deepStrictEqual(columnAt(result, x), nearestAt(result, x));
      }
    });

    it("spans the whole plot without gaps, in fractions before measuring", () => {
      const columns = hoverColumns(run({}, null));
      assert.strictEqual(columns[0]?.x0, 0);
      assert.strictEqual(columns.at(-1)?.x1, 1);
      columns.slice(1).forEach((column, i) => {
        assert.strictEqual(column.x0, columns[i]?.x1);
      });
    });
  });

  describe("before the width is measured", () => {
    it("lays x out in fractions of the plot and y in pixels", () => {
      const first = run({}, null);
      const measured = run({});
      assert.strictEqual(first.plotWidth, 1);
      assert.strictEqual(first.width, null);
      first.series[0]?.points.forEach((point, i) => {
        const after = measured.series[0]?.points[i];
        assert.closeTo(point.x, (after?.x ?? 0) / 528, 1e-12);
        assert.strictEqual(point.y, after?.y);
      });
    });

    it("insets nothing, since a pixel inset has no fraction", () => {
      const { x } = run(
        {
          data: [
            { month: 1, a: 3 },
            { month: 9, a: 9 },
          ],
          series: [line("a", { dots: true })],
        },
        null,
      );
      assert.deepStrictEqual(x._tag === "linear" && x.range, [0, 1]);
    });
  });

  describe("utility marks", () => {
    it("widens an automatic y domain to a reference line's values", () => {
      const above = run({ series: [line("a"), referenceLine({ y: 40 })] });
      assert.deepStrictEqual(above.y.domain, [0, 45]);
      const range = run({
        series: [line("a"), referenceLine({ y: -10, y2: 2 })],
      });
      assert.deepStrictEqual(range.y.domain, [-15, 30]);
    });

    it("widens a numeric x domain to a vertical reference line", () => {
      const result = layout(
        {
          data: [1, 2, 3, 4].map((week) => ({ week, a: week })),
          xKey: "week",
          series: [line("a"), referenceLine({ x: 10 })],
        },
        WIDTH,
      );
      assert.deepStrictEqual(result.x.domain, [1, 10]);
    });

    it("keeps a fixed yDomain, where a value outside it draws nothing", () => {
      const result = run({
        yDomain: [0, 30],
        series: [line("a"), referenceLine({ y: 40, label: "Goal" })],
      });
      assert.deepStrictEqual(result.y.domain, [0, 30]);
      const reference = seriesOf(result, 1, "referenceLine");
      assert.deepStrictEqual(reference.lines, []);
      assert.strictEqual(reference.badge, undefined);
    });

    it("draws a labelled line across the plot, the badge at its end", () => {
      const result = run({
        series: [line("a"), referenceLine({ y: 40, label: "Target" })],
      });
      const reference = seriesOf(result, 1, "referenceLine");
      const y = result.y.at(40);
      assert.deepStrictEqual(reference.lines, [
        { x1: 0, y1: y, x2: 528, y2: y },
      ]);
      const { badge } = reference;
      if (badge === undefined) throw new Error("no badge");
      assert.strictEqual(badgeX(badge, result.plotWidth), 475);
      assert.deepStrictEqual(
        [badge.topY, badge.width, badge.text],
        [y - 7, 51, "Target"],
      );
    });

    it("covers whole categories with an x range on a band x", () => {
      const result = run({
        series: [line("a"), referenceLine({ x: "Feb", x2: "Mar" })],
      });
      const reference = seriesOf(result, 1, "referenceLine");
      const { x } = result;
      if (x._tag !== "band") throw new Error("x is no band");
      const left = (x.at("Feb") ?? 0) + x.bandwidth / 2 - x.step / 2;
      const right = (x.at("Mar") ?? 0) + x.bandwidth / 2 + x.step / 2;
      assert.deepStrictEqual(reference.band, {
        x: left,
        y: 0,
        width: right - left,
        height: 244,
      });
      assert.deepStrictEqual(
        reference.lines.map(({ x1 }) => x1),
        [left, right],
      );
    });

    it("places a label before measuring where it lands once measured", () => {
      const marks = [
        referenceLine({ y: 20, label: "Mid" }),
        referenceLine({ y: 20, label: "Mid", labelPosition: "start" }),
        referenceLine({ y: 10, y2: 20, label: "Range" }),
        referenceLine({ x: "Feb", label: "Launch" }),
        referenceLine({ x: "Feb", x2: "Mar", label: "Promo" }),
        referenceLine({ x: "Jan", label: "A label wider than half a band" }),
      ];
      for (const mark of marks) {
        const badgeOf = (width: number | null) => {
          const result = run({ series: [line("a"), mark] }, width);
          const { badge } = seriesOf(result, 1, "referenceLine");
          if (badge === undefined) throw new Error("no badge");
          return badge;
        };
        const before = badgeOf(null);
        const after = badgeOf(WIDTH);
        const plotWidth = WIDTH - 72;
        assert.closeTo(
          badgeX({ ...before, anchor: before.anchor * plotWidth }, plotWidth),
          badgeX(after, plotWidth),
          1e-9,
        );
        assert.strictEqual(before.topY, after.topY);
      }
    });

    it("feeds an error bar's and a band's bounds into the y domain", () => {
      assert.deepStrictEqual(
        run({
          data: RANGES,
          series: [line("a"), errorBar({ high: "hi", low: "lo" })],
        }).y.domain,
        [-5, 35],
      );
      assert.deepStrictEqual(
        run({
          data: RANGES,
          series: [line("a"), band({ upper: "hi", lower: "lo" })],
        }).y.domain,
        [-5, 35],
      );
    });

    it("takes no palette slot", () => {
      const result = run({
        data: RANGES,
        series: [
          band({ upper: "hi", lower: "lo" }),
          line("a"),
          errorBar({ high: "hi", low: "lo" }),
          referenceLine({ y: 10 }),
          line("b"),
        ],
      });
      assert.deepStrictEqual(
        result.series.map(({ color }) => color),
        [
          DEFAULT_SERIES_COLOR,
          CATEGORICAL[0],
          "var(--color-text-primary)",
          "var(--color-border-emphasized)",
          CATEGORICAL[1],
        ],
      );
    });

    it("paints a band with the color of the line it follows", () => {
      const colors = run({
        data: RANGES,
        series: [
          band({ upper: "hi", lower: "lo", series: "b" }),
          line("a"),
          line("b"),
          band({ upper: "hi", lower: "lo", series: "missing" }),
          band({ upper: "hi", lower: "lo", series: "a", opacity: 0.3 }),
          band({ upper: "hi", lower: "lo", color: "red" }),
        ],
      }).series.map(({ color }) => color);
      assert.deepStrictEqual(colors, [
        CATEGORICAL[1],
        CATEGORICAL[0],
        CATEGORICAL[1],
        DEFAULT_SERIES_COLOR,
        CATEGORICAL[0],
        "red",
      ]);
    });

    it("paints a band that follows a bar with the fallback color", () => {
      const result = run({
        data: RANGES,
        series: [bar("a"), band({ upper: "hi", lower: "lo", series: "a" })],
      });
      assert.strictEqual(result.series[1]?.color, DEFAULT_SERIES_COLOR);
    });

    it("draws an error bar at the x of the grouped bar it follows", () => {
      const result = run({
        data: RANGES,
        series: [
          bar("a", { group: "g" }),
          bar("b", { group: "g" }),
          errorBar({ high: "hi", low: "lo", series: "b" }),
          errorBar({ high: "hi", low: "lo", series: "missing" }),
        ],
      });
      const followed = seriesOf(result, 2, "errorBar");
      assert.deepStrictEqual(
        followed.whiskers.map(({ x }) => x),
        barOf(result, 1).points.map(({ x }) => x),
      );
      assert.deepStrictEqual(
        followed.points.map(({ x }) => x),
        points(run({ data: RANGES })).map(([x]) => x),
      );
      const broken = seriesOf(result, 3, "errorBar");
      assert.deepStrictEqual(broken.whiskers, broken.points);
      assert.deepStrictEqual(
        broken.points.map(({ y, y0 }) => [y, y0]),
        RANGES.map((row) => [
          result.y.at(Number(row.hi)),
          result.y.at(Number(row.lo)),
        ]),
      );
    });

    it("counts a band's points for the nearest row, the first series winning", () => {
      const result = run({
        data: RANGES,
        series: [band({ upper: "hi", lower: "lo" }), line("a")],
      });
      assert.deepStrictEqual(
        hoverColumns(result).map(({ series }) => series),
        [0, 0, 0, 0],
      );
    });
  });

  describe("point mode", () => {
    const SCATTER: readonly ChartRow[] = [
      { x: 2, a: 5, b: 5 },
      { x: 2.2, a: 5.1, b: 8 },
      { x: 8, a: 2, b: 2.3 },
    ];
    const scatter = (
      series: LayoutInput["series"],
      width: number | null = WIDTH,
    ) =>
      layout(
        {
          data: SCATTER,
          xKey: "x",
          series,
          xDomain: [0, 10],
          yDomain: [0, 10],
        },
        width,
      );
    const REACH_PADDING = 8;

    /** Whether `(x, y)` is inside the polygon `vertices`. */
    const isInside = (vertices: readonly number[][], x: number, y: number) => {
      let inside = false;
      vertices.forEach(([x1 = 0, y1 = 0], k) => {
        const [x2 = 0, y2 = 0] = vertices.at(k - 1) ?? [];
        if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
          inside = !inside;
      });
      return inside;
    };

    /** A hit test of the cells: the dot whose cell is topmost under `(x, y)`. */
    const hitTest = (result: Layout) => {
      const cells = pointCells(result).map(({ index, series, d }) => ({
        index,
        series,
        vertices: d
          .slice(1, -1)
          .split("L")
          .map((vertex) => vertex.split(",").map(Number)),
      }));
      return (x: number, y: number) => {
        const cell = cells.findLast(({ vertices }) => isInside(vertices, x, y));
        return cell && { index: cell.index, series: cell.series };
      };
    };

    /**
     * What Astryx's `buildPointIndex().nearest` picks, and whether the pointer
     * sits so near a reach's edge or a tie that a fraction of a pixel decides.
     */
    const astryxPick = (result: Layout, x: number, y: number) => {
      let best: { index: number; series: number } | undefined;
      let distance = Number.POSITIVE_INFINITY;
      let isClose = false;
      result.series.forEach((series, s) => {
        if (series._tag !== "dot") return;
        const reach = series.radius + REACH_PADDING;
        series.points.forEach((point, index) => {
          const to = Math.hypot(point.x - x, point.y - y);
          if (Math.abs(to - reach) < 0.2) isClose = true;
          if (to > reach) return;
          if (Math.abs(to - distance) < 0.2 && to !== distance) isClose = true;
          if (to <= distance) {
            best = { index, series: s };
            distance = to;
          }
        });
      });
      return { best, isClose };
    };

    /** Offsets from each dot to sample the pointer at, in pixels. */
    const OFFSETS = Array.from({ length: 67 }, (_, k) => -30 + k * 0.9);

    const expectAstryxPicks = (result: Layout) => {
      const cellAt = hitTest(result);
      const samples = result.series.flatMap(({ points }) =>
        points.flatMap((point) =>
          OFFSETS.flatMap((dx) =>
            OFFSETS.map((dy) => [point.x + dx, point.y + dy] as const),
          ),
        ),
      );
      for (const [x, y] of samples) {
        const { best, isClose } = astryxPick(result, x, y);
        if (!isClose) assert.deepStrictEqual(cellAt(x, y), best);
      }
    };

    it("is a measured chart whose primary series are all dots", () => {
      assert.isTrue(isPointMode(scatter([dot("a"), dot("b")])));
      assert.isTrue(isPointMode(scatter([dot("a"), referenceLine({ y: 4 })])));
      assert.isFalse(isPointMode(scatter([dot("a"), line("b")])));
      assert.isFalse(isPointMode(scatter([dot("a")], null)));
      assert.isFalse(isPointMode(scatter([referenceLine({ y: 4 })])));
    });

    it("gives the pointer the nearest dot in an overlap, as Astryx does", () => {
      const result = scatter([dot("a")]);
      const cellAt = hitTest(result);
      const [first, second] = result.series[0]?.points ?? [];
      assert.isTrue(
        first !== undefined &&
          second !== undefined &&
          Math.hypot(second.x - first.x, second.y - first.y) < 2 * 12,
        "the two reaches overlap",
      );
      if (first !== undefined && second !== undefined) {
        const third = (from: number, to: number) => from + (to - from) / 3;
        assert.deepStrictEqual(
          cellAt(third(first.x, second.x), third(first.y, second.y)),
          { index: 0, series: 0 },
        );
        assert.deepStrictEqual(
          cellAt(third(second.x, first.x), third(second.y, first.y)),
          { index: 1, series: 0 },
        );
      }
      expectAstryxPicks(result);
    });

    it("gives a dot drawn on another to the later-painted one", () => {
      const result = scatter([dot("a"), dot("b")]);
      const point = result.series[0]?.points[0];
      assert.deepStrictEqual(
        point && hitTest(result)(point.x + 1, point.y + 1),
        { index: 0, series: 1 },
      );
      assert.isFalse(
        pointCells(result).some(
          ({ index, series }) => index === 0 && series === 0,
        ),
      );
      expectAstryxPicks(result);
    });

    it("leaves the pointer beyond every reach with no dot", () => {
      const result = scatter([dot("a", { radius: 6 })]);
      const cellAt = hitTest(result);
      const point = result.series[0]?.points[2];
      if (point === undefined) assert.fail("no third point");
      else {
        assert.deepStrictEqual(cellAt(point.x + 13, point.y), {
          index: 2,
          series: 0,
        });
        assert.isUndefined(cellAt(point.x + 15, point.y));
      }
    });

    it("picks between dots of different sizes as Astryx does", () => {
      expectAstryxPicks(
        scatter([dot("a", { radius: 10 }), dot("b", { radius: 2 })]),
      );
      expectAstryxPicks(
        scatter([dot("a", { radius: 2 }), dot("b", { radius: 10 })]),
      );
    });

    it("steps through dots by x then paint order, and through rows otherwise", () => {
      assert.deepStrictEqual(
        chartTargets(scatter([dot("a"), dot("b")])).map(
          ({ index, series, mode }) =>
            `${String(index)}:${String(series)}:${mode}`,
        ),
        [
          "0:0:point",
          "0:1:point",
          "1:0:point",
          "1:1:point",
          "2:0:point",
          "2:1:point",
        ],
      );
      const lines = run({ series: [line("a")] });
      assert.deepStrictEqual(
        chartTargets(lines),
        hoverColumns(lines).map(({ index, series }) => ({
          index,
          series,
          mode: "row",
        })),
      );
    });
  });
});
