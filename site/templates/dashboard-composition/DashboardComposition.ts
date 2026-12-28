import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { currency, dateTimeFormat } from "astryx-effect/chartFormat.ts";
import { area, line } from "astryx-effect/chartMarks.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { List } from "astryx-effect/List.ts";
import { proportional, Table, type TableColumn } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowDown as ArrowDownSvg,
  ArrowUp as ArrowUpSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowUp = svg(ArrowUpSvg);

// ============= DATA =============

// The portfolio's value on these days; the days between are filled in.
const VALUE_ANCHORS: readonly (readonly [day: number, value: number])[] = [
  [0, 230_000],
  [14, 238_000],
  [28, 245_000],
  [42, 250_000],
  [56, 245_000],
  [70, 258_000],
  [84, 252_000],
  [98, 260_000],
  [112, 255_000],
  [126, 245_000],
  [140, 222_000],
  [154, 218_000],
  [168, 225_000],
  [182, 232_000],
  [196, 225_000],
  [210, 235_000],
  [224, 240_000],
  [238, 245_000],
  [252, 235_000],
  [266, 248_000],
  [280, 255_000],
  [294, 260_000],
  [308, 268_000],
  [322, 275_000],
  [336, 278_000],
  [350, 285_000],
  [364, 288_000],
  [378, 290_000],
  [392, 292_000],
  [406, 294_200],
];

const LAST_DAY = 406;
const YEAR_START = Date.UTC(2024, 9, 14);
const YEAR_END = Date.UTC(2025, 9, 14);

// Oct 2024 to Oct 2025, with the same noise on every render.
const PORTFOLIO_VALUES = VALUE_ANCHORS.slice(1).flatMap(([d1, v1], i) => {
  const [d0, v0] = VALUE_ANCHORS[i] ?? [0, 0];
  const length = d1 - d0 + (d1 === LAST_DAY ? 1 : 0);
  return Array.from({ length }, (_, offset) => {
    const day = d0 + offset;
    const base = v0 + (v1 - v0) * (offset / (d1 - d0));
    const seed = Math.sin(day * 12.9898 + 78.233) * 43_758.5453;
    const noise = (seed - Math.floor(seed) - 0.5) * 3600;
    return {
      date: YEAR_START + ((YEAR_END - YEAR_START) * day) / LAST_DAY,
      value: Math.round(base + noise),
    };
  });
});

const METRICS = [
  { value: "$294,200", change: "+14.8%", label: "Total value" },
  { value: "14.8%", change: "+2.1%", label: "Annual return" },
  { value: "2.8%", change: "$2,060/qtr", label: "Dividend yield" },
  { value: "23", change: "+4 YTD", label: "Total asset holdings" },
];

const TOP_ASSETS = [
  { ticker: "AAPL", name: "Apple Inc.", value: "$87,200", change: "+18.4%" },
  {
    ticker: "MSFT",
    name: "Microsoft Corp.",
    value: "$72,500",
    change: "+14.7%",
  },
  { ticker: "NVDA", name: "NVIDIA Corp.", value: "$63,800", change: "+31.2%" },
  {
    ticker: "VTI",
    name: "Vanguard Total Stock",
    value: "$58,400",
    change: "+11.3%",
  },
  {
    ticker: "BND",
    name: "Vanguard Total Bond",
    value: "$45,600",
    change: "+4.2%",
  },
];

// A day of prices, one every 15 minutes for 96 points, the same on every render.
const genSpark = (
  seed: number,
  start: number,
  end: number,
  volatility: number,
  length = 96,
): readonly number[] => {
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0;
    return s / 0x1_00_00_00_00;
  };
  let drift = 0;
  return Array.from({ length }, (_, i) => {
    const t = i / (length - 1);
    const trend = start + (end - start) * t;
    const wave =
      Math.sin(t * Math.PI * 2.3 + seed * 0.13) * volatility * 1.4 +
      Math.sin(t * Math.PI * 5.7 + seed * 0.41) * volatility * 0.9 +
      Math.sin(t * Math.PI * 13.1 + seed * 0.07) * volatility * 0.5;
    drift = drift * 0.55 + (rand() - 0.5) * volatility * 2.2;
    const spike = rand() < 0.04 ? (rand() - 0.5) * volatility * 4 : 0;
    return Math.round((trend + wave + drift + spike) * 100) / 100;
  });
};

const MARKET_INDICES = [
  {
    name: "Dow Jones",
    ticker: "DJI",
    price: "43,821.67",
    change: "+0.42%",
    positive: true,
    spark: genSpark(1337, 78, 84, 3.2),
  },
  {
    name: "NASDAQ",
    ticker: "IXIC",
    price: "18,942.18",
    change: "-0.50%",
    positive: false,
    spark: genSpark(2042, 86, 78, 3.8),
  },
  {
    name: "S&P 500",
    ticker: "SPX",
    price: "5,918.33",
    change: "+0.21%",
    positive: true,
    spark: genSpark(3155, 71, 75, 2.8),
  },
  {
    name: "NYSE Composite",
    ticker: "NYA",
    price: "19,752.41",
    change: "-0.20%",
    positive: false,
    spark: genSpark(4287, 70, 65, 3),
  },
  {
    name: "NVIDIA Corp.",
    ticker: "NVDA",
    price: "$177.39",
    change: "+0.93%",
    positive: true,
    spark: genSpark(5519, 60, 67, 3.6),
  },
  {
    name: "Intel Corp.",
    ticker: "INTC",
    price: "$50.38",
    change: "+4.89%",
    positive: true,
    spark: genSpark(6701, 40, 51, 2.6),
  },
  {
    name: "Nokia Corp.",
    ticker: "NOK",
    price: "$8.82",
    change: "+6.65%",
    positive: true,
    spark: genSpark(7823, 30, 41, 2.4),
  },
  {
    name: "Tesla, Inc.",
    ticker: "TSLA",
    price: "$360.59",
    change: "-5.42%",
    positive: false,
    spark: genSpark(8945, 90, 76, 4.2),
  },
];

interface StockRow {
  readonly id: string;
  readonly ticker: string;
  readonly price: string;
  readonly dailyPts: number;
  readonly dailyPct: number;
  readonly weekChg: number;
  readonly spark: readonly number[];
}

const TRENDING_STOCKS: readonly StockRow[] = [
  {
    id: "1",
    ticker: "AAPL",
    price: "$188.72",
    dailyPts: 1.35,
    dailyPct: 0.72,
    weekChg: 22.4,
    spark: genSpark(11_023, 60, 70, 2.6, 48),
  },
  {
    id: "2",
    ticker: "MSFT",
    price: "$415.6",
    dailyPts: 3.2,
    dailyPct: 0.78,
    weekChg: 18.6,
    spark: genSpark(12_591, 55, 65, 2.4, 48),
  },
  {
    id: "3",
    ticker: "NVDA",
    price: "$177.39",
    dailyPts: 1.65,
    dailyPct: 0.93,
    weekChg: 45.2,
    spark: genSpark(13_744, 40, 68, 3.8, 48),
  },
  {
    id: "4",
    ticker: "AMZN",
    price: "$186.5",
    dailyPts: -0.8,
    dailyPct: -0.43,
    weekChg: 15.3,
    spark: genSpark(14_882, 70, 63, 2.5, 48),
  },
  {
    id: "5",
    ticker: "GOOGL",
    price: "$155.72",
    dailyPts: 2.1,
    dailyPct: 1.37,
    weekChg: 12.8,
    spark: genSpark(15_967, 50, 60, 2.7, 48),
  },
  {
    id: "6",
    ticker: "META",
    price: "$505.3",
    dailyPts: 4.5,
    dailyPct: 0.9,
    weekChg: 35.1,
    spark: genSpark(17_105, 45, 61, 3, 48),
  },
  {
    id: "7",
    ticker: "TSLA",
    price: "$360.59",
    dailyPts: -20.67,
    dailyPct: -5.42,
    weekChg: -8.3,
    spark: genSpark(18_249, 90, 64, 4.4, 48),
  },
  {
    id: "8",
    ticker: "INTC",
    price: "$50.38",
    dailyPts: 2.35,
    dailyPct: 4.89,
    weekChg: -12.5,
    spark: genSpark(19_388, 65, 57, 2.8, 48),
  },
  {
    id: "9",
    ticker: "AMD",
    price: "$162.45",
    dailyPts: -1.2,
    dailyPct: -0.73,
    weekChg: 28.7,
    spark: genSpark(20_471, 50, 63, 2.9, 48),
  },
  {
    id: "10",
    ticker: "NFLX",
    price: "$628.9",
    dailyPts: 5.4,
    dailyPct: 0.87,
    weekChg: 42.1,
    spark: genSpark(21_556, 42, 58, 2.6, 48),
  },
];

// ============= MESSAGES =============

const TimeRange = Schema.Literals([
  "1 month",
  "3 months",
  "6 months",
  "1 year",
  "5 years",
  "All time",
]);

const isTimeRange = Schema.is(TimeRange);

const TIME_RANGE_ITEMS = TimeRange.literals.map((range) => ({
  value: range,
  label: range,
}));

const DashboardCompositionMessage = UiSchema.TaggedEnum({
  RequestedRangeOpen: {},
  RequestedRangeClose: {},
  PickedRange: { range: TimeRange },
  PressedViewMore: {},
});

// ============= STYLES =============

const styles = stylex.create({
  // Two columns only where a quarter of the row fits the assets: Astryx's
  // `GridSpan` of 3 leaves empty columns on narrower screens.
  chartRow: {
    display: "grid",
    gap: spacingVars["--spacing-4"],
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      "@media (min-width: 1200px)": "minmax(0, 3fr) minmax(0, 1fr)",
    },
  },
});

// ============= CHART COMPONENTS =============

const PortfolioChart = <M>(h: Html.H<M>) =>
  Chart(h, {
    key: "portfolio-value",
    props: {
      data: PORTFOLIO_VALUES,
      xKey: "date",
      series: [
        area("value", {
          label: "Portfolio value",
          color: dataVars["--color-data-categorical-green"],
          gradient: true,
          opacity: 0.3,
          formatValue: currency("$", {
            compact: false,
            maximumFractionDigits: 0,
          }),
        }),
      ],
      height: 340,
      xDomain: [YEAR_START, YEAR_END],
      yDomain: [200_000, 320_000],
      grid: { tickCount: 4 },
      axes: [
        {
          position: "bottom",
          formatTick: dateTimeFormat({ month: "short", timeZone: "UTC" }),
        },
        { position: "left", tickCount: 4, formatTick: currency() },
      ],
      formatXValue: dateTimeFormat({ dateStyle: "medium", timeZone: "UTC" }),
      tooltip: true,
    },
  });

const Sparkline = <M>(
  h: Html.H<M>,
  props: {
    readonly name: string;
    readonly data: readonly number[];
    readonly isPositive: boolean;
    readonly height: number;
    readonly strokeWidth: number;
  },
) =>
  Chart(h, {
    key: `sparkline-${props.name}`,
    props: {
      data: props.data.map((value, tick) => ({ tick, value })),
      xKey: "tick",
      series: [
        line("value", {
          label: `${props.name}, past 24 hours`,
          strokeWidth: props.strokeWidth,
          color: props.isPositive
            ? dataVars["--color-data-categorical-green"]
            : dataVars["--color-data-categorical-red"],
        }),
      ],
      height: props.height,
      margin: { top: 2, right: 0, bottom: 2, left: 0 },
      xDomain: [0, props.data.length - 1],
      yDomain: [Math.min(...props.data), Math.max(...props.data)],
    },
  });

// ============= CARD COMPONENTS =============

const ValueWithChange = <M>(
  h: Html.H<M>,
  value: string,
  change: string,
  isPositive: boolean,
) =>
  HStack(h, { gap: 3, vAlign: "center" }).children(
    Text(h, { type: "display-3", weight: "bold" }).children(value),
    HStack(h, { gap: 1, vAlign: "center" }).children(
      isPositive
        ? Icon(h, { icon: ArrowUp, size: "xsm", color: "success" })
        : Icon(h, { icon: ArrowDown, size: "xsm", color: "error" }),
      Text(h, { type: "body", color: "secondary" }).children(change),
    ),
  );

const MetricCard = <M>(h: Html.H<M>, metric: (typeof METRICS)[number]) =>
  Card(h).children(
    VStack(h, { gap: 1 }).children(
      ValueWithChange(
        h,
        metric.value,
        metric.change,
        !metric.change.startsWith("-"),
      ),
      Text(h, { type: "body", color: "secondary" }).children(metric.label),
    ),
  );

const MarketCard = <M>(h: Html.H<M>, index: (typeof MARKET_INDICES)[number]) =>
  Card(h).children(
    VStack(h, { gap: 4 }).children(
      VStack(h, { gap: 0 }).children(
        Heading(h, { level: 3 }).children(index.name),
        Text(h, { type: "supporting", color: "secondary" }).children(
          index.ticker,
        ),
      ),
      Sparkline(h, {
        name: index.name,
        data: index.spark,
        isPositive: index.positive,
        height: 40,
        strokeWidth: 1.5,
      }),
      ValueWithChange(h, index.price, index.change, index.positive),
    ),
  );

const CardHeader = <M>(h: Html.H<M>, title: string, linkLabel: string) =>
  HStack(h, { hAlign: "between", vAlign: "center" }).children(
    Heading(h, { level: 3, accessibilityLevel: 2 }).children(title),
    Link(h, { href: "#" }, linkLabel),
  );

const TopAssetsCard = <M>(h: Html.H<M>) =>
  Card(h).children(
    VStack(h, { gap: 4 }).children(
      CardHeader(h, "Top Assets", "View all"),
      List(
        h,
        { density: "spacious" },
        TOP_ASSETS.map((asset) => ({
          label: Text(h, { weight: "bold" }).children(asset.ticker),
          description: asset.name,
          href: "#",
          startContent: Avatar(h, {
            key: asset.ticker,
            name: asset.ticker,
            size: "md",
          }),
          endContent: VStack(h, { gap: 0, hAlign: "end" }).children(
            Text(h, { type: "body" }).children(asset.value),
            Badge(h, {
              label: asset.change,
              variant: asset.change.startsWith("-") ? "red" : "green",
            }),
          ),
        })),
      ),
    ),
  );

// ============= TRENDING STOCKS TABLE =============

const ChangeBadge = <M>(
  h: Html.H<M>,
  value: number,
  fractionDigits: number,
  unit = "",
) =>
  Badge(h, {
    label: `${value >= 0 ? "+" : ""}${value.toFixed(fractionDigits)}${unit}`,
    variant: value >= 0 ? "green" : "red",
  });

const trendingColumns = <M>(
  h: Html.H<M>,
): readonly TableColumn<StockRow, M>[] => [
  {
    key: "ticker",
    header: "Ticker",
    width: proportional(1),
    renderCell: (row) =>
      Text(h, { type: "body", weight: "bold" }).children(row.ticker),
  },
  { key: "price", header: "Price", width: proportional(1) },
  {
    key: "dailyPts",
    header: "Daily Chg (pts)",
    width: proportional(1),
    renderCell: (row) => ChangeBadge(h, row.dailyPts, 2),
  },
  {
    key: "dailyPct",
    header: "Daily Chg (%)",
    width: proportional(1),
    renderCell: (row) => ChangeBadge(h, row.dailyPct, 2, "%"),
  },
  {
    key: "weekChg",
    header: "52W Chg (%)",
    width: proportional(1),
    renderCell: (row) => ChangeBadge(h, row.weekChg, 1, "%"),
  },
  {
    key: "spark",
    header: "24h Trend",
    width: proportional(1),
    renderCell: (row) =>
      Sparkline(h, {
        name: row.ticker,
        data: row.spark,
        isPositive: row.dailyPct >= 0,
        height: 24,
        strokeWidth: 1,
      }),
  },
];

// ============= MAIN COMPONENT =============

const METRIC_COLUMNS = { minWidth: 280, max: 2, repeat: "fit" } as const;

export const DashboardComposition = Html.component({
  name: "DashboardComposition",
  model: Schema.Struct({
    timeRange: TimeRange,
    isRangeOpen: Schema.Boolean,
  }),
  message: DashboardCompositionMessage,
}).make({
  init: () => ({ timeRange: "1 year" as const, isRangeOpen: false }),
  update: {
    RequestedRangeOpen: ($) => $.evolve({ isRangeOpen: true }),
    RequestedRangeClose: ($) => $.evolve({ isRangeOpen: false }),
    PickedRange: ($, { range }) => $.evolve({ timeRange: range }),
    // Demo only: replace this toast with the call that performs the action.
    PressedViewMore: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: the full market overview would open here",
          uniqueID: "more-market",
        }),
      ),
  },
  view: (h, model) =>
    Layout(h, {
      height: "fill",
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VStack(h, { gap: 6 }).children(
          HStack(h, { hAlign: "between", vAlign: "center" }).children(
            Heading(h, { level: 1 }).children("My Portfolio"),
            DropdownMenu(h, {
              key: "time-range",
              props: { open: model.isRangeOpen, items: TIME_RANGE_ITEMS },
              onEmit: {
                RequestedOpen: () =>
                  DashboardCompositionMessage.RequestedRangeOpen(),
                RequestedClose: () =>
                  DashboardCompositionMessage.RequestedRangeClose(),
                Picked: ({ value }) =>
                  isTimeRange(value)
                    ? DashboardCompositionMessage.PickedRange({ range: value })
                    : undefined,
                Highlighted: () => undefined,
                RequestedQuery: () => undefined,
                Settled: () => undefined,
              },
              renderTrigger: ({ trigger }) =>
                Button(h, {
                  label: model.timeRange,
                  variant: "secondary",
                  size: "lg",
                  endContent: Icon(h, { icon: "chevronDown", size: "sm" }),
                  element: trigger({ element: h.button }),
                }),
            }),
          ),
          Grid(h, { columns: METRIC_COLUMNS, gap: 4 }).children(
            ...[0, 2].map((start) =>
              Grid(h, { columns: METRIC_COLUMNS, gap: 4 }).children(
                ...METRICS.slice(start, start + 2).map((metric) =>
                  MetricCard(h, metric),
                ),
              ),
            ),
          ),
          h.div
            .class(stylex.props(styles.chartRow).className ?? "")
            .children(
              Card(h).children(
                VStack(h, { gap: 4 }).children(
                  CardHeader(h, "Portfolio Value", "View details"),
                  PortfolioChart(h),
                ),
              ),
              TopAssetsCard(h),
            ),
          Divider(h),
          HStack(h, { hAlign: "between", vAlign: "start" }).children(
            VStack(h, { gap: 1 }).children(
              Heading(h, { level: 1, accessibilityLevel: 2 }).children(
                "Market Today",
              ),
              Text(h, { type: "body", color: "secondary" }).children(
                "Past 24 hours",
              ),
            ),
            Button(h, {
              label: "View more",
              variant: "secondary",
              size: "lg",
              onPress: DashboardCompositionMessage.PressedViewMore(),
            }),
          ),
          Grid(h, {
            columns: { minWidth: 320, max: 8, repeat: "fit" },
            gap: 4,
          }).children(...MARKET_INDICES.map((index) => MarketCard(h, index))),
          Card(h).children(
            VStack(h, { paddingBlockEnd: 4 }).children(
              Heading(h, { level: 3 }).children("Trending Stocks"),
            ),
            Table(h, {
              data: TRENDING_STOCKS,
              columns: trendingColumns(h),
              idKey: "id",
              hasHover: true,
              dividers: "rows",
            }),
          ),
        ),
      ),
    }),
});
