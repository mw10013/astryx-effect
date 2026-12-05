import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowDown as ArrowDownSvg,
  ArrowUp as ArrowUpSvg,
  RefreshCw as RefreshCwSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowUp = svg(ArrowUpSvg);
const RefreshCw = svg(RefreshCwSvg);

// ============= DATA =============

// Active users, 96 points over 24h at 15-minute intervals: Apr 1 14:00 to Apr 2 14:00.
// prettier-ignore
const ACTIVE_USERS: readonly (readonly [allUsers: number, desktop: number, mobile: number])[] = [
  [116, 79, 37], [118, 80, 38], [117, 79, 38], [119, 81, 38],
  [116, 79, 37], [113, 76, 37], [109, 72, 37], [111, 74, 37],
  [110, 72, 38], [107, 69, 38], [104, 66, 38], [101, 62, 39],
  [100, 57, 43], [99, 54, 45], [97, 50, 47], [95, 46, 49],
  [93, 41, 52], [91, 39, 52], [89, 37, 52], [87, 36, 51],
  [85, 34, 51], [83, 32, 51], [80, 30, 50], [77, 28, 49],
  [75, 26, 49], [76, 26, 50], [76, 27, 49], [75, 27, 48],
  [73, 27, 46], [71, 27, 44], [69, 27, 42], [67, 28, 39],
  [65, 29, 36], [63, 29, 34], [61, 30, 31], [60, 31, 29],
  [59, 33, 26], [58, 34, 24], [57, 35, 22], [56, 36, 20],
  [56, 38, 18], [56, 39, 17], [57, 40, 17], [56, 40, 16],
  [56, 41, 15], [55, 41, 14], [55, 41, 14], [54, 40, 14],
  [54, 40, 14], [53, 39, 14], [53, 39, 14], [52, 38, 14],
  [51, 37, 14], [50, 36, 14], [49, 35, 14], [49, 35, 14],
  [48, 34, 14], [48, 33, 15], [49, 33, 16], [49, 32, 17],
  [50, 31, 19], [51, 30, 21], [52, 29, 23], [54, 28, 26],
  [56, 27, 29], [58, 26, 32], [61, 26, 35], [64, 27, 37],
  [67, 28, 39], [70, 30, 40], [73, 33, 40], [76, 37, 39],
  [80, 43, 37], [85, 49, 36], [90, 55, 35], [95, 61, 34],
  [99, 66, 33], [102, 69, 33], [104, 72, 32], [104, 72, 32],
  [106, 74, 32], [109, 76, 33], [112, 78, 34], [114, 80, 34],
  [116, 81, 35], [117, 81, 36], [119, 83, 36], [119, 82, 37],
  [120, 83, 37], [115, 78, 37], [111, 74, 37], [110, 73, 37],
  [113, 76, 37], [116, 79, 37], [118, 81, 37], [120, 83, 37],
];

const LAST_POINT = ACTIVE_USERS.length - 1;

// The point's time label: Astryx's data labels the last point 14:00, not 13:45.
const pointLabel = (index: number) => {
  if (index === LAST_POINT) {
    return "Apr 2 14:00";
  }
  const minutes = 14 * 60 + index * 15;
  const day = minutes < 24 * 60 ? 1 : 2;
  const hour = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  return `Apr ${String(day)} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const X_AXIS_TICKS = [0, 32, 64, LAST_POINT];
const Y_AXIS_MAX = 120;
const Y_AXIS_TICKS = [0, 20, 40, 60, 80, 100, 120];

const METRICS = [
  {
    label: "Monthly Visitors",
    value: "27.3 k",
    change: "+18.2%",
    positive: true,
  },
  {
    label: "Monthly Page Views",
    value: "48.2 k",
    change: "+12.5%",
    positive: true,
  },
  {
    label: "Avg. Session",
    value: "4.5 min",
    change: "-14.3%",
    positive: false,
  },
  { label: "Bounce Rate", value: "42.3%", change: "-8.7%", positive: false },
];

// 30 days per metric card, weekends at indices 5-6, 12-13, 19-20 and 26-27.
// prettier-ignore
const SPARKLINES = [
  [48, 46, 44, 42, 40, 18, 16, 38, 36, 34, 32, 30, 12, 10, 28, 26, 28, 32, 36, 14, 12, 40, 44, 48, 52, 56, 28, 24, 58, 62],
  [36, 38, 35, 37, 36, 14, 12, 38, 36, 34, 37, 35, 12, 10, 36, 34, 36, 35, 38, 14, 12, 40, 44, 50, 54, 56, 26, 22, 58, 60],
  [58, 56, 60, 58, 62, 30, 26, 60, 58, 62, 60, 58, 28, 24, 56, 54, 50, 46, 42, 18, 14, 38, 36, 34, 32, 30, 10, 8, 28, 26],
  [52, 56, 50, 54, 58, 62, 60, 54, 52, 56, 50, 54, 60, 58, 50, 48, 46, 44, 40, 46, 44, 38, 36, 34, 36, 32, 38, 36, 30, 28],
];

// The data palette, by the token each series draws in.
const dataColors = stylex.create({
  blue: { color: dataVars["--color-data-categorical-blue"] },
  orange: { color: dataVars["--color-data-categorical-orange"] },
  green: { color: dataVars["--color-data-categorical-green"] },
  purple: { color: dataVars["--color-data-categorical-purple"] },
  neutral: { color: dataVars["--color-data-neutral"] },
});

type DataColor = keyof typeof dataColors;

interface Segment {
  readonly label: string;
  readonly value: number;
  readonly color: DataColor;
}

const REGIONS: readonly Segment[] = [
  { label: "NORAM", value: 38, color: "blue" },
  { label: "EMEA", value: 28, color: "orange" },
  { label: "APAC", value: 22, color: "green" },
  { label: "LATAM", value: 8, color: "purple" },
  { label: "Other", value: 4, color: "neutral" },
];

const ROLES: readonly Segment[] = [
  { label: "Engineer", value: 45, color: "blue" },
  { label: "Manager", value: 20, color: "orange" },
  { label: "Designer", value: 15, color: "green" },
  { label: "Data Scientist", value: 12, color: "purple" },
  { label: "Other", value: 8, color: "neutral" },
];

interface PageRow {
  readonly id: string;
  readonly page: string;
  readonly views: number;
  readonly newUsers: string;
  readonly avgTime: string;
  readonly exits: string;
}

const TOP_PAGES: readonly PageRow[] = [
  {
    id: "1",
    page: "/home",
    views: 8420,
    newUsers: "62.3%",
    avgTime: "3:42",
    exits: "18.5%",
  },
  {
    id: "2",
    page: "/products",
    views: 6150,
    newUsers: "45.1%",
    avgTime: "4:15",
    exits: "22.8%",
  },
  {
    id: "3",
    page: "/pricing",
    views: 4830,
    newUsers: "38.7%",
    avgTime: "2:58",
    exits: "35.2%",
  },
  {
    id: "4",
    page: "/blog",
    views: 3920,
    newUsers: "71.4%",
    avgTime: "5:30",
    exits: "12.1%",
  },
  {
    id: "5",
    page: "/docs",
    views: 3410,
    newUsers: "29.8%",
    avgTime: "6:12",
    exits: "8.4%",
  },
  {
    id: "6",
    page: "/about",
    views: 2980,
    newUsers: "55.6%",
    avgTime: "2:15",
    exits: "28.3%",
  },
  {
    id: "7",
    page: "/contact",
    views: 2540,
    newUsers: "48.2%",
    avgTime: "1:48",
    exits: "41.7%",
  },
  {
    id: "8",
    page: "/changelog",
    views: 2210,
    newUsers: "22.1%",
    avgTime: "4:55",
    exits: "15.6%",
  },
  {
    id: "9",
    page: "/support",
    views: 1870,
    newUsers: "59.3%",
    avgTime: "3:22",
    exits: "30.9%",
  },
  {
    id: "10",
    page: "/careers",
    views: 1520,
    newUsers: "83.1%",
    avgTime: "2:34",
    exits: "45.2%",
  },
];

interface EventRow {
  readonly id: string;
  readonly event: string;
  readonly count: number;
  readonly users: number;
  readonly newUsers: number;
}

const TOP_EVENTS: readonly EventRow[] = [
  { id: "1", event: "page_view", count: 18_420, users: 12_300, newUsers: 4920 },
  {
    id: "2",
    event: "session_start",
    count: 14_850,
    users: 9870,
    newUsers: 3950,
  },
  { id: "3", event: "first_visit", count: 8230, users: 8230, newUsers: 8230 },
  {
    id: "4",
    event: "user_engagement",
    count: 6120,
    users: 4510,
    newUsers: 1580,
  },
  { id: "5", event: "click", count: 3540, users: 2680, newUsers: 940 },
  { id: "6", event: "scroll", count: 2910, users: 2140, newUsers: 750 },
  { id: "7", event: "form_submit", count: 1870, users: 1350, newUsers: 540 },
  { id: "8", event: "video_play", count: 1240, users: 980, newUsers: 390 },
  { id: "9", event: "search", count: 960, users: 720, newUsers: 290 },
  { id: "10", event: "share", count: 580, users: 410, newUsers: 160 },
];

// One locale on the server and in every browser, so both draw the same text.
const formatCount = (n: number) => n.toLocaleString("en-US");

const TOP_PAGES_MAX_VIEWS = Math.max(...TOP_PAGES.map((d) => d.views));
const TOP_EVENTS_MAX_COUNT = Math.max(...TOP_EVENTS.map((d) => d.count));

// ============= MESSAGES =============

const DemoAction = Schema.Literals([
  "Reload",
  "MoreDemographics",
  "MoreEngagement",
]);
type DemoAction = typeof DemoAction.Type;

// Demo only: replace each toast with the call that performs the action.
const DEMO_TOASTS: Record<
  DemoAction,
  { readonly body: string; readonly uniqueID: string }
> = {
  Reload: {
    body: "Demo: the active-users data would reload here",
    uniqueID: "reload-active-users",
  },
  MoreDemographics: {
    body: "Demo: the full demographics breakdown would open here",
    uniqueID: "more-demographics",
  },
  MoreEngagement: {
    body: "Demo: the full engagement report would open here",
    uniqueID: "more-engagement",
  },
};

const DashboardMessage = UiSchema.TaggedEnum({
  HoveredChartPoint: { index: Schema.Int },
  LeftChart: {},
  PressedDemoAction: { action: DemoAction },
});
type DashboardMessage = typeof DashboardMessage.Type;

// ============= STYLES =============

const styles = stylex.create({
  // The line chart's box: 300px with the y-axis gutter and the x-axis row,
  // as recharts lays out its margins.
  chart: {
    display: "grid",
    gridTemplateColumns: "40px 1fr",
    gridTemplateRows: "1fr 30px",
    height: 300,
    paddingBlockStart: 5,
    paddingInlineEnd: 10,
    boxSizing: "border-box",
  },
  axis: {
    position: "relative",
  },
  tick: {
    position: "absolute",
    fontSize: 12,
    lineHeight: 1,
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
  },
  yTick: {
    insetInlineEnd: 8,
    transform: "translateY(-50%)",
  },
  xTick: {
    insetBlockStart: 9,
    transform: "translateX(-50%)",
  },
  // The last tick ends at the plot's edge rather than overflowing it.
  xTickLast: {
    transform: "translateX(-100%)",
  },
  plot: {
    position: "relative",
  },
  svg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    overflow: "visible",
  },
  gridLine: {
    stroke: colorVars["--color-border"],
  },
  hitZone: {
    fill: "transparent",
  },
  tooltip: {
    position: "absolute",
    insetBlockStart: 0,
    pointerEvents: "none",
    zIndex: 1,
  },
  sparkline: {
    height: 40,
    padding: 5,
    boxSizing: "border-box",
  },
  sparklineSvg: {
    display: "block",
    width: "100%",
    height: "100%",
    overflow: "visible",
  },
  bar: {
    display: "flex",
    height: 24,
    overflow: "hidden",
    borderRadius: 4,
  },
  segment: {
    backgroundColor: "currentColor",
  },
});

const classOf = (...style: readonly stylex.StyleXStyles[]) =>
  stylex.props(...style).className ?? "";

// ============= CHART COMPONENTS =============

// Heroicons' solid `StopIcon`: Lucide's square is an outline.
const STOP = svg(
  '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clip-rule="evenodd" /></svg>',
);

const Swatch = <M>(h: Html.H<M>, color: DataColor) =>
  Icon(h, { icon: STOP, size: "xsm", xstyle: dataColors[color] });

const SERIES = [
  {
    name: "All Users",
    color: "blue",
    value: (i: number) => ACTIVE_USERS[i][0],
  },
  {
    name: "Desktop",
    color: "orange",
    value: (i: number) => ACTIVE_USERS[i][1],
  },
  {
    name: "Mobile",
    color: "purple",
    value: (i: number) => ACTIVE_USERS[i][2],
  },
] as const;

const ChartLegendItem = <M>(h: Html.H<M>, color: DataColor, label: string) =>
  HStack(h, { gap: 2, vAlign: "center" }).children(
    Swatch(h, color),
    Text(h, { type: "supporting", color: "secondary" }).children(label),
  );

const ChartTooltip = <M>(h: Html.H<M>, index: number) =>
  Card(h, { padding: 3 }).children(
    VStack(h, { gap: 1 }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        pointLabel(index),
      ),
      ...SERIES.map((series) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Swatch(h, series.color),
          Text(h, { type: "supporting" }).children(
            `${series.name}: ${String(series.value(index))}`,
          ),
        ),
      ),
    ),
  );

const percent = (fraction: number) => `${String(fraction * 100)}%`;

const percentAlong = (index: number) => percent(index / LAST_POINT);

// The polyline's points in the plot's own units: x the point's index, y the
// value counted down from the axis' top.
const linePoints = (values: readonly number[], top: number) =>
  values.map((v, i) => `${String(i)},${String(top - v)}`).join(" ");

const ActiveUsersChart = (
  h: Html.H<DashboardMessage>,
  hoveredPoint: number | null,
) => {
  const plotSvg = h.svg
    .class(classOf(styles.svg))
    .attrs({
      viewBox: `0 0 ${String(LAST_POINT)} ${String(Y_AXIS_MAX)}`,
      preserveAspectRatio: "none",
      "aria-hidden": "true",
    })
    .on("pointerleave", DashboardMessage.LeftChart())
    .children(
      ...Y_AXIS_TICKS.map((tick) =>
        h.line.class(classOf(styles.gridLine)).attrs({
          x1: "0",
          x2: String(LAST_POINT),
          y1: String(Y_AXIS_MAX - tick),
          y2: String(Y_AXIS_MAX - tick),
          "vector-effect": "non-scaling-stroke",
        }),
      ),
      hoveredPoint === null
        ? null
        : h.line.class(classOf(styles.gridLine)).attrs({
            x1: String(hoveredPoint),
            x2: String(hoveredPoint),
            y1: "0",
            y2: String(Y_AXIS_MAX),
            "vector-effect": "non-scaling-stroke",
          }),
      ...SERIES.map((series) =>
        h.polyline.class(classOf(dataColors[series.color])).attrs({
          points: linePoints(
            ACTIVE_USERS.map((_, i) => series.value(i)),
            Y_AXIS_MAX,
          ),
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linejoin": "round",
          "vector-effect": "non-scaling-stroke",
        }),
      ),
      // One hit zone per point, half a step either side, so a pointer anywhere
      // over the plot picks the nearest point.
      ...ACTIVE_USERS.map((_, i) =>
        h.rect
          .class(classOf(styles.hitZone))
          .attrs({
            x: String(Math.max(0, i - 0.5)),
            y: "0",
            width: i === 0 || i === LAST_POINT ? "0.5" : "1",
            height: String(Y_AXIS_MAX),
          })
          .on("pointerenter", DashboardMessage.HoveredChartPoint({ index: i })),
      ),
    );

  const tooltip =
    hoveredPoint === null
      ? null
      : h.div
          .class(classOf(styles.tooltip))
          .style(
            hoveredPoint > LAST_POINT / 2
              ? {
                  right: `calc(${percent(1 - hoveredPoint / LAST_POINT)} + 10px)`,
                }
              : { left: `calc(${percentAlong(hoveredPoint)} + 10px)` },
          )
          .children(ChartTooltip(h, hoveredPoint));

  return VStack(h, { gap: 3 }).children(
    h.div.class(classOf(styles.chart)).children(
      h.div.class(classOf(styles.axis)).children(
        ...Y_AXIS_TICKS.map((tick) =>
          h.span
            .class(classOf(styles.tick, styles.yTick))
            .style({ top: percent(1 - tick / Y_AXIS_MAX) })
            .children(String(tick)),
        ),
      ),
      h.div.class(classOf(styles.plot)).children(plotSvg, tooltip),
      h.div,
      h.div.class(classOf(styles.axis)).children(
        ...X_AXIS_TICKS.map((tick) =>
          h.span
            .class(
              classOf(
                styles.tick,
                styles.xTick,
                tick === LAST_POINT && styles.xTickLast,
              ),
            )
            .style({ left: percentAlong(tick) })
            .children(pointLabel(tick)),
        ),
      ),
    ),
    HStack(h, { gap: 6, vAlign: "center" }).children(
      ...SERIES.map((series) => ChartLegendItem(h, series.color, series.name)),
    ),
  );
};

const Sparkline = <M>(h: Html.H<M>, data: readonly number[]) => {
  const top = Math.max(...data);
  return h.div.class(classOf(styles.sparkline)).children(
    h.svg
      .class(classOf(styles.sparklineSvg, dataColors.blue))
      .attrs({
        viewBox: `0 0 ${String(data.length - 1)} ${String(top)}`,
        preserveAspectRatio: "none",
        "aria-hidden": "true",
      })
      .children(
        h.polyline.attrs({
          points: linePoints(data, top),
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linejoin": "round",
          "vector-effect": "non-scaling-stroke",
        }),
      ),
  );
};

// ============= CARD COMPONENTS =============

const MetricCard = <M>(
  h: Html.H<M>,
  metric: (typeof METRICS)[number],
  sparkline: readonly number[],
) =>
  Card(h).children(
    VStack(h, { gap: 2 }).children(
      Heading(h, { level: 4, accessibilityLevel: 3 }).children(metric.label),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Heading(h, { level: 2, accessibilityLevel: 4 }).children(metric.value),
        HStack(h, { gap: 1, vAlign: "center" }).children(
          metric.positive
            ? Icon(h, { icon: ArrowUp, size: "xsm", color: "success" })
            : Icon(h, { icon: ArrowDown, size: "xsm", color: "error" }),
          Text(h, { type: "body", color: "secondary" }).children(metric.change),
        ),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        "Last 30 days vs. Previous",
      ),
      Sparkline(h, sparkline),
    ),
  );

const StackedBarCard = <M>(
  h: Html.H<M>,
  title: string,
  data: readonly Segment[],
) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return Card(h).children(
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
      HStack(h, { gap: 4, wrap: "wrap" }).children(
        ...data.map((d) =>
          VStack(h, { gap: 0 }).children(
            HStack(h, { gap: 2, vAlign: "center" }).children(
              Swatch(h, d.color),
              Text(h, { type: "supporting" }).children(d.label),
            ),
            Text(h, { type: "supporting", color: "secondary" }).children(
              `${String(d.value)} - ${((d.value / total) * 100).toFixed(2)}%`,
            ),
          ),
        ),
      ),
    ),
  );
};

// ============= TABLE COMPONENTS =============

const topPagesColumns = <M>(
  h: Html.H<M>,
): readonly TableColumn<PageRow, M>[] => [
  { key: "page", header: "Page", width: pixel(160) },
  {
    key: "views",
    header: "Views",
    width: proportional(1),
    renderCell: (item) =>
      VStack(h, { gap: 1 }).children(
        ProgressBar(h, {
          key: `page-${item.id}`,
          label: `${item.page} views`,
          isLabelHidden: true,
          props: { value: item.views, max: TOP_PAGES_MAX_VIEWS },
        }),
        Text(h, { type: "supporting" }).children(
          `${formatCount(item.views)} views`,
        ),
      ),
  },
  { key: "newUsers", header: "New Users", width: pixel(120) },
  { key: "avgTime", header: "Avg. Time", width: pixel(120) },
];

const topEventsColumns = <M>(
  h: Html.H<M>,
): readonly TableColumn<EventRow, M>[] => [
  { key: "event", header: "Event", width: pixel(160) },
  {
    key: "count",
    header: "Count",
    width: proportional(1),
    renderCell: (item) =>
      VStack(h, { gap: 1 }).children(
        ProgressBar(h, {
          key: `event-${item.id}`,
          label: String(item.count),
          isLabelHidden: true,
          props: { value: item.count, max: TOP_EVENTS_MAX_COUNT },
        }),
        Text(h, { type: "supporting" }).children(formatCount(item.count)),
      ),
  },
  {
    key: "users",
    header: "Users",
    width: pixel(120),
    renderCell: (item) => formatCount(item.users),
  },
  {
    key: "newUsers",
    header: "New Users",
    width: pixel(120),
    renderCell: (item) => formatCount(item.newUsers),
  },
];

const TableCard = <M, T extends { readonly id: string }>(
  h: Html.H<M>,
  props: {
    readonly title: string;
    readonly linkLabel: string;
    readonly linkHref: string;
    readonly data: readonly T[];
    readonly columns: readonly TableColumn<T, M>[];
  },
) =>
  Card(h).children(
    HStack(h, {
      hAlign: "between",
      vAlign: "center",
      paddingBlockEnd: 6,
    }).children(
      Heading(h, { level: 4, accessibilityLevel: 3 }).children(props.title),
      Link(h, { href: props.linkHref }, props.linkLabel),
    ),
    Table(h, {
      data: props.data,
      columns: props.columns,
      idKey: "id",
      density: "compact",
      dividers: "rows",
      hasHover: true,
    }),
  );

// ============= MAIN COMPONENT =============

const SectionHeader = <M>(h: Html.H<M>, title: string, action: View.Input<M>) =>
  HStack(h, { hAlign: "between", vAlign: "center" }).children(
    Heading(h, { level: 3, accessibilityLevel: 2 }).children(title),
    action,
  );

const ViewMoreButton = (h: Html.H<DashboardMessage>, action: DemoAction) =>
  Button(h, {
    label: "View more",
    variant: "secondary",
    size: "md",
    onPress: DashboardMessage.PressedDemoAction({ action }),
  });

const TWO_UP = { minWidth: 320, max: 2, repeat: "fit" } as const;

export const Dashboard = Html.component({
  name: "Dashboard",
  model: Schema.Struct({
    hoveredPoint: Schema.NullOr(Schema.Int),
  }),
  message: DashboardMessage,
}).make({
  init: () => ({ hoveredPoint: null }),
  update: ($, message) => {
    switch (message._tag) {
      case "HoveredChartPoint": {
        return $.evolve({ hoveredPoint: () => message.index });
      }
      case "LeftChart": {
        return $.evolve({ hoveredPoint: () => null });
      }
      case "PressedDemoAction": {
        return $.send(ToastProvider, showToast(DEMO_TOASTS[message.action]));
      }
    }
  },
  view: (h, model) =>
    Layout(h, {
      height: "fill",
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VisuallyHidden(h, { as: "h1" }).children("Dashboard"),
        VStack(h, { gap: 6 }).children(
          VStack(h, { gap: 6 }).children(
            SectionHeader(
              h,
              "Active users",
              Button(h, {
                label: "Reload",
                variant: "secondary",
                size: "md",
                icon: Icon(h, { icon: RefreshCw, size: "sm" }),
                onPress: DashboardMessage.PressedDemoAction({
                  action: "Reload",
                }),
              }),
            ),
            ActiveUsersChart(h, model.hoveredPoint),
          ),
          Grid(h, { columns: TWO_UP, gap: 4 }).children(
            ...[0, 2].map((start) =>
              Grid(h, {
                columns: { minWidth: 240, max: 2, repeat: "fit" },
                gap: 4,
              }).children(
                ...METRICS.slice(start, start + 2).map((metric, i) =>
                  MetricCard(h, metric, SPARKLINES[start + i] ?? []),
                ),
              ),
            ),
          ),
          Divider(h),
          SectionHeader(
            h,
            "Demographics",
            ViewMoreButton(h, "MoreDemographics"),
          ),
          Grid(h, { columns: TWO_UP, gap: 4 }).children(
            StackedBarCard(h, "Region", REGIONS),
            StackedBarCard(h, "Role", ROLES),
          ),
          Divider(h),
          SectionHeader(h, "Engagement", ViewMoreButton(h, "MoreEngagement")),
          Grid(h, { columns: TWO_UP, gap: 4 }).children(
            TableCard(h, {
              title: "Top pages",
              linkLabel: "All pages",
              linkHref: "#",
              data: TOP_PAGES,
              columns: topPagesColumns(h),
            }),
            TableCard(h, {
              title: "Top events",
              linkLabel: "All events",
              linkHref: "#",
              data: TOP_EVENTS,
              columns: topEventsColumns(h),
            }),
          ),
        ),
      ),
    }),
});
