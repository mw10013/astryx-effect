import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { compactNumber, numberFormat } from "astryx-effect/chartFormat.ts";
import { area, line } from "astryx-effect/chartMarks.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { Selector } from "astryx-effect/Selector.ts";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowDown as ArrowDownSvg,
  ArrowUp as ArrowUpSvg,
  Download as DownloadSvg,
  MousePointerClick as MousePointerClickSvg,
  Users as UsersSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowUp = svg(ArrowUpSvg);
const Download = svg(DownloadSvg);
const MousePointerClick = svg(MousePointerClickSvg);
const Users = svg(UsersSvg);

// Heroicons' solid `StopIcon`: Lucide's square is an outline.
const STOP = svg(
  '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clip-rule="evenodd" /></svg>',
);

// ============= STYLES =============

const dataColors = stylex.create({
  blue: { color: dataVars["--color-data-categorical-blue"] },
  teal: { color: dataVars["--color-data-categorical-teal"] },
  green: { color: dataVars["--color-data-categorical-green"] },
  orange: { color: dataVars["--color-data-categorical-orange"] },
  purple: { color: dataVars["--color-data-categorical-purple"] },
  neutral: { color: dataVars["--color-data-neutral"] },
});

const styles = stylex.create({
  // Wider tracks on wide screens than the grid's own `minWidth`.
  metricsGrid: {
    gridTemplateColumns: {
      default: null,
      "@media (min-width: 900px)": "repeat(auto-fit, minmax(320px, 1fr))",
    },
  },
  bar: {
    display: "flex",
    height: 24,
    overflow: "hidden",
    borderRadius: 4,
  },
  segment: { backgroundColor: "currentColor" },
  sectionIcon: {
    width: spacingVars["--spacing-8"],
    backgroundColor: colorVars["--color-background-muted"],
    borderRadius: radiusVars["--radius-element"],
  },
});

const classOf = (...style: readonly stylex.StyleXStyles[]) =>
  stylex.props(...style).className ?? "";

// ============= DATA =============

interface Metric {
  readonly label: string;
  readonly value: string;
  // Whether a rising value is good (engagement) or bad (bounce rate).
  readonly higherIsBetter: boolean;
  // Percent change over a day, week, month and year.
  readonly deltas: {
    readonly dd: number;
    readonly ww: number;
    readonly mm: number;
    readonly yy: number;
  };
  readonly spark: readonly number[];
}

const TREND_DAYS = 90;

// Deterministic noise in [0, 1), so the server and the browser draw the same data.
function noise(i: number, seed: number): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43_758.5453;
  return x - Math.floor(x);
}

const spark = (seed: number, trend: number): readonly number[] => {
  let drift = 0;
  return Array.from({ length: TREND_DAYS }, (_, day) => {
    const base = 50 + (trend * day * 24) / TREND_DAYS;
    const weekly = Math.sin((day * Math.PI * 2) / 7 + seed) * 2.5;
    drift = drift * 0.72 + (noise(day, seed) - 0.5) * 7;
    const jitter = (noise(day, seed + 17) - 0.5) * 8;
    const burst =
      noise(day, seed + 91) > 0.9 ? (noise(day, seed + 43) - 0.4) * 20 : 0;
    return Math.round(base + weekly + drift + jitter + burst);
  });
};

const OVERVIEW_METRICS: readonly Metric[] = [
  {
    label: "Active users",
    value: "1.28M",
    higherIsBetter: true,
    deltas: { dd: 0.4, ww: 2.1, mm: 6.4, yy: 18.2 },
    spark: spark(1, 1.1),
  },
  {
    label: "New users",
    value: "184.2K",
    higherIsBetter: true,
    deltas: { dd: 1.2, ww: 3.8, mm: 9.1, yy: 24.6 },
    spark: spark(2, 1.4),
  },
  {
    label: "Sessions",
    value: "4.62M",
    higherIsBetter: true,
    deltas: { dd: 0.2, ww: 1.4, mm: 5.2, yy: 15.9 },
    spark: spark(3, 0.9),
  },
  {
    label: "Avg. session",
    value: "6m 42s",
    higherIsBetter: true,
    deltas: { dd: -0.3, ww: 0.8, mm: 2.1, yy: -4.3 },
    spark: spark(4, 0.3),
  },
  {
    label: "Pages / session",
    value: "5.3",
    higherIsBetter: true,
    deltas: { dd: 0.1, ww: -0.6, mm: 1.2, yy: 3.7 },
    spark: spark(5, 0.4),
  },
  {
    label: "Bounce rate",
    value: "38.6%",
    higherIsBetter: false,
    deltas: { dd: -0.2, ww: -1.1, mm: -2.4, yy: -6.8 },
    spark: spark(6, -0.5),
  },
  {
    label: "DAU / MAU",
    value: "52.1%",
    higherIsBetter: true,
    deltas: { dd: 0.3, ww: 1, mm: 3.2, yy: 8.4 },
    spark: spark(7, 0.7),
  },
  {
    label: "Conversion rate",
    value: "3.84%",
    higherIsBetter: true,
    deltas: { dd: -0.1, ww: 0.9, mm: 2.6, yy: 11.2 },
    spark: spark(8, 0.6),
  },
  {
    label: "Activation rate",
    value: "61.4%",
    higherIsBetter: true,
    deltas: { dd: 0.2, ww: 1.3, mm: 4.1, yy: 12.7 },
    spark: spark(9, 0.8),
  },
  {
    label: "30-day retention",
    value: "27.4%",
    higherIsBetter: true,
    deltas: { dd: 0.1, ww: -0.4, mm: 1.8, yy: 5.3 },
    spark: spark(10, -0.3),
  },
  {
    label: "Churn rate",
    value: "4.7%",
    higherIsBetter: false,
    deltas: { dd: -0.1, ww: -0.5, mm: -1.3, yy: -3.9 },
    spark: spark(11, -0.6),
  },
  {
    label: "Avg. load time",
    value: "1.4s",
    higherIsBetter: false,
    deltas: { dd: 0.2, ww: 0.6, mm: -2.2, yy: -8.1 },
    spark: spark(12, 0.35),
  },
];

// Daily active users by device. Weekends swing traffic from desktop to
// mobile, and each day carries its own jitter plus the occasional spike.
const ACTIVE_TREND = Array.from({ length: TREND_DAYS }, (_, day) => {
  const isWeekend = day % 7 === 5 || day % 7 === 6;
  const spike = noise(day, 61) > 0.88 ? 1 : 0;
  const thousands = (n: number) => Math.round(n) * 1000;
  return {
    label: `Day ${String(day + 1)}`,
    desktop: thousands(
      520 +
        (day * 90) / TREND_DAYS +
        (isWeekend ? -110 : 20) +
        (noise(day, 11) - 0.5) * 80,
    ),
    mobile: thousands(
      680 +
        (day * 150) / TREND_DAYS +
        (isWeekend ? 85 : -15) +
        (noise(day, 23) - 0.5) * 125 +
        spike * 130,
    ),
    tablet: thousands(
      140 + (isWeekend ? 24 : -5) + (noise(day, 37) - 0.5) * 40 + spike * 18,
    ),
  };
});

interface BreakdownSegment {
  readonly label: string;
  readonly value: number;
  readonly color: keyof typeof dataColors;
}

const AGE_DATA: readonly BreakdownSegment[] = [
  { label: "18–24", value: 26, color: "blue" },
  { label: "25–34", value: 34, color: "teal" },
  { label: "35–44", value: 21, color: "green" },
  { label: "45–54", value: 12, color: "orange" },
  { label: "55+", value: 7, color: "neutral" },
];

const GENDER_DATA: readonly BreakdownSegment[] = [
  { label: "Female", value: 48, color: "purple" },
  { label: "Male", value: 46, color: "blue" },
  { label: "Other / undisclosed", value: 6, color: "neutral" },
];

const DEVICE_DATA: readonly BreakdownSegment[] = [
  { label: "Mobile", value: 58, color: "blue" },
  { label: "Desktop", value: 34, color: "teal" },
  { label: "Tablet", value: 8, color: "orange" },
];

interface AcqRow {
  readonly id: string;
  readonly channel: string;
  readonly users: number;
  readonly share: number;
  readonly delta: number;
}

const ACQUISITION: readonly AcqRow[] = [
  {
    id: "a1",
    channel: "Organic search",
    users: 486_200,
    share: 38,
    delta: 4.2,
  },
  { id: "a2", channel: "Direct", users: 295_400, share: 23, delta: 1.1 },
  { id: "a3", channel: "Social", users: 217_800, share: 17, delta: 8.6 },
  { id: "a4", channel: "Referral", users: 141_900, share: 11, delta: -2.3 },
  { id: "a5", channel: "Email", users: 89_200, share: 7, delta: 3.4 },
  { id: "a6", channel: "Paid ads", users: 51_300, share: 4, delta: -1.8 },
];

const ACQ_MAX = Math.max(...ACQUISITION.map((a) => a.users));

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];
const SEGMENT_OPTIONS = [
  { value: "all", label: "All users" },
  { value: "new", label: "New users" },
  { value: "returning", label: "Returning users" },
];
const DEVICE_OPTIONS = [
  { value: "all", label: "All devices" },
  { value: "mobile", label: "Mobile" },
  { value: "desktop", label: "Desktop" },
  { value: "tablet", label: "Tablet" },
];

const labelFor = (
  options: readonly { readonly value: string; readonly label: string }[],
  value: Select.SelectValue,
) => options.find((option) => option.value === value)?.label ?? "";

// One locale on the server and in every browser, so both draw the same text.
const formatCount = (n: number) => n.toLocaleString("en-US");

const formatDelta = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;

// ============= MESSAGES =============

const FilterField = Schema.Literals(["range", "segment", "device"]);

const DashboardComparisonMessage = UiSchema.TaggedEnum({
  PickedFilter: { field: FilterField, value: Select.SelectValue },
  PressedExport: {},
});

// ============= METRIC CARDS =============

const DeltaValue = <M>(h: Html.H<M>, label: string, value: number) =>
  Text(h, {
    type: "body",
    weight: "bold",
    color: "primary",
    hasTabularNumbers: true,
  }).children(
    `${formatDelta(value)} `,
    Text(h, { type: "inherit", weight: "normal", color: "secondary" }).children(
      label,
    ),
  );

const MetricCard = <M>(h: Html.H<M>, metric: Metric) => {
  const isUp = metric.deltas.ww >= 0;
  const isFavorable = metric.higherIsBetter === isUp;
  return Card(h, { padding: 4 }).children(
    VStack(h, { gap: 4 }).children(
      VStack(h, { gap: 1 }).children(
        Text(h, { type: "label", color: "secondary" }).children(metric.label),
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Heading(h, { level: 1, accessibilityLevel: 3 }).children(
            metric.value,
          ),
          Icon(h, {
            icon: isUp ? ArrowUp : ArrowDown,
            size: "sm",
            color: isFavorable ? "success" : "error",
          }),
        ),
      ),
      // Decorative: the value and the deltas already say what it shows.
      VStack(h)
        .attr("aria-hidden", "true")
        .children(
          Chart(h, {
            key: `sparkline-${metric.label}`,
            props: {
              data: metric.spark.map((value, day) => ({ day, value })),
              xKey: "day",
              series: [
                line("value", {
                  color:
                    dataVars[
                      isFavorable
                        ? "--color-data-categorical-green"
                        : "--color-data-categorical-orange"
                    ],
                  strokeWidth: 1.25,
                }),
              ],
              height: 48,
              margin: { top: 4, right: 0, bottom: 0, left: 0 },
              xDomain: [0, TREND_DAYS - 1],
              yDomain: [0, Math.max(...metric.spark)],
            },
          }),
        ),
      Grid(h, { columns: 2, gap: 2 }).children(
        DeltaValue(h, "d/d", metric.deltas.dd),
        DeltaValue(h, "w/w", metric.deltas.ww),
        DeltaValue(h, "m/m", metric.deltas.mm),
        DeltaValue(h, "y/y", metric.deltas.yy),
      ),
    ),
  );
};

// ============= ACTIVE USERS TREND =============

const tooltipCount = numberFormat({
  notation: "compact",
  maximumFractionDigits: 2,
});

const ActiveUsersTrend = <M>(h: Html.H<M>) =>
  Chart(h, {
    key: "active-users",
    props: {
      data: ACTIVE_TREND,
      xKey: "label",
      series: [
        area("mobile", {
          label: "Mobile",
          color: dataVars["--color-data-categorical-blue"],
          gradient: true,
          stroke: true,
          formatValue: tooltipCount,
        }),
        area("desktop", {
          label: "Desktop",
          color: dataVars["--color-data-categorical-teal"],
          gradient: true,
          stroke: true,
          formatValue: tooltipCount,
        }),
        line("tablet", {
          label: "Tablet",
          color: dataVars["--color-data-categorical-orange"],
          strokeWidth: 1.5,
          formatValue: tooltipCount,
        }),
      ],
      height: 280,
      grid: {},
      axes: [
        { position: "bottom", maxTicks: 4 },
        { position: "left", formatTick: compactNumber },
      ],
      tooltip: true,
      legend: true,
    },
  });

// ============= BREAKDOWN =============

const BreakdownCard = <M>(
  h: Html.H<M>,
  title: string,
  data: readonly BreakdownSegment[],
) =>
  Card(h).children(
    VStack(h, { gap: 4 }).children(
      Heading(h, { level: 4, accessibilityLevel: 3 }).children(title),
      h.div
        .class(classOf(styles.bar))
        .attr("aria-hidden", "true")
        .children(
          ...data.map((d) =>
            h.div
              .class(classOf(styles.segment, dataColors[d.color]))
              .style({ flexGrow: String(d.value) }),
          ),
        ),
      VStack(h, { gap: 2 }).children(
        ...data.map((d) =>
          HStack(h, { hAlign: "between", vAlign: "center" }).children(
            HStack(h, { gap: 2, vAlign: "center" }).children(
              Icon(h, { icon: STOP, size: "xsm", xstyle: dataColors[d.color] }),
              Text(h, { type: "supporting", color: "secondary" }).children(
                d.label,
              ),
            ),
            Text(h, {
              type: "supporting",
              weight: "semibold",
              hasTabularNumbers: true,
            }).children(`${String(d.value)}%`),
          ),
        ),
      ),
    ),
  );

// ============= ACQUISITION TABLE =============

const acquisitionColumns = <M>(
  h: Html.H<M>,
): readonly TableColumn<AcqRow, M>[] => [
  {
    key: "channel",
    header: "Channel",
    width: pixel(160),
    renderCell: (item) =>
      Text(h, { type: "body", weight: "semibold" }).children(item.channel),
  },
  {
    key: "users",
    header: "Users",
    width: proportional(1),
    renderCell: (item) =>
      VStack(h, { gap: 1 }).children(
        ProgressBar(h, {
          key: `users-${item.id}`,
          label: `${item.channel} users`,
          isLabelHidden: true,
          props: { value: item.users, max: ACQ_MAX },
        }),
        Text(h, {
          type: "supporting",
          color: "secondary",
          hasTabularNumbers: true,
        }).children(formatCount(item.users)),
      ),
  },
  {
    key: "share",
    header: "Share",
    width: pixel(90),
    renderCell: (item) =>
      Text(h, { type: "body", hasTabularNumbers: true }).children(
        `${String(item.share)}%`,
      ),
  },
  {
    key: "delta",
    header: "w/w",
    width: pixel(100),
    renderCell: (item) =>
      Badge(h, {
        variant: item.delta > 0 ? "green" : "red",
        label: formatDelta(item.delta),
      }),
  },
];

// ============= MAIN =============

const SectionHeading = <M>(
  h: Html.H<M>,
  props: {
    readonly title: string;
    readonly hint: string;
    readonly icon?: Glyph;
  },
) =>
  HStack(h, {
    hAlign: "between",
    vAlign: "center",
    gap: 3,
    wrap: "wrap",
  }).children(
    HStack(h, { gap: 3, vAlign: "center" }).children(
      props.icon &&
        AspectRatio(
          h,
          {
            ratio: 1,
            fit: "center",
            xstyle: styles.sectionIcon,
          },
          Icon(h, { icon: props.icon, size: "sm", color: "secondary" }),
        ),
      Heading(h, { level: 2 }).children(props.title),
    ),
    Text(h, { type: "supporting", color: "secondary" }).children(props.hint),
  );

export const DashboardComparison = Html.component({
  name: "DashboardComparison",
  model: Schema.Struct({
    range: Select.SelectValue,
    segment: Select.SelectValue,
    device: Select.SelectValue,
  }),
  message: DashboardComparisonMessage,
}).make({
  init: () => ({ range: "90d", segment: "all", device: "all" }),
  update: {
    // The data is a fixed snapshot, so the filters only label the view.
    PickedFilter: ($, { field, value }) => $.evolve({ [field]: () => value }),
    // Demo only: replace this toast with the call that performs the action.
    PressedExport: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: this dashboard would export here",
          uniqueID: "export-dashboard",
        }),
      ),
  },
  view: (h, model) => {
    const filter = (
      field: typeof FilterField.Type,
      label: string,
      items: typeof RANGE_OPTIONS,
    ) =>
      Selector(h, {
        key: field,
        label,
        isLabelHidden: true,
        props: { items, value: model[field] },
        onEmit: {
          Picked: ({ value }) =>
            DashboardComparisonMessage.PickedFilter({ field, value }),
        },
      });
    const summary = [
      labelFor(SEGMENT_OPTIONS, model.segment),
      labelFor(DEVICE_OPTIONS, model.device),
      labelFor(RANGE_OPTIONS, model.range),
    ].join(" · ");
    return Layout(h, {
      height: "fill",
      contentWidth: 1440,
      header: LayoutHeader(
        h,
        { hasDivider: true },
        HStack(h, {
          gap: 3,
          vAlign: "center",
          hAlign: "between",
          wrap: "wrap",
        }).children(
          VStack(h, { gap: 0 }).children(
            Heading(h, { level: 1 }).children("Data Dashboard"),
            Text(h, { type: "supporting", color: "secondary" }).children(
              `User analytics overview · ${summary}`,
            ),
          ),
          HStack(h, { gap: 1, wrap: "wrap" }).children(
            filter("range", "Date range", RANGE_OPTIONS),
            filter("segment", "Segment", SEGMENT_OPTIONS),
            filter("device", "Device", DEVICE_OPTIONS),
            Button(h, {
              label: "Export",
              variant: "secondary",
              icon: Icon(h, { icon: Download, size: "sm" }),
              onPress: DashboardComparisonMessage.PressedExport(),
            }),
          ),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VStack(h, { gap: 10 }).children(
          VStack(h, { gap: 6 }).children(
            SectionHeading(h, {
              title: "Key metrics",
              hint: "Change vs. prior day, week, month, and year",
              icon: Users,
            }),
            Grid(h, {
              columns: { minWidth: 240, max: 4, repeat: "fit" },
              gap: 3,
              xstyle: styles.metricsGrid,
            }).children(
              ...OVERVIEW_METRICS.map((metric) => MetricCard(h, metric)),
            ),
          ),
          VStack(h, { gap: 6 }).children(
            SectionHeading(h, {
              title: "Devices",
              hint: "Daily active users (thousands)",
              icon: MousePointerClick,
            }),
            Card(h, { padding: 6 }).children(
              VStack(h, { gap: 6 }).children(
                Text(h, { type: "label" }).children(
                  "Daily active users by device type",
                ),
                ActiveUsersTrend(h),
              ),
            ),
          ),
          Divider(h),
          VStack(h, { gap: 6 }).children(
            SectionHeading(h, {
              title: "Audience demographics",
              hint: "Share of active users",
              icon: Users,
            }),
            Grid(h, {
              columns: { minWidth: 320, max: 3, repeat: "fit" },
              gap: 4,
            }).children(
              BreakdownCard(h, "Age", AGE_DATA),
              BreakdownCard(h, "Gender", GENDER_DATA),
              BreakdownCard(h, "Device", DEVICE_DATA),
            ),
          ),
          VStack(h, { gap: 6 }).children(
            SectionHeading(h, {
              title: "Acquisition channels",
              hint: "How users find the product",
            }),
            Card(h).children(
              Table(h, {
                data: ACQUISITION,
                columns: acquisitionColumns(h),
                idKey: "id",
                density: "balanced",
                dividers: "rows",
                hasHover: true,
              }),
            ),
          ),
        ),
      ),
    });
  },
});
