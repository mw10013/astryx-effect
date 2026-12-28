import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { numberFormat } from "astryx-effect/chartFormat.ts";
import { line } from "astryx-effect/chartMarks.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { pixel, Table, type TableColumn } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Token, type TokenColor } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowDown as ArrowDownSvg,
  ArrowUp as ArrowUpSvg,
  Download as DownloadSvg,
  TrendingDown as TrendingDownSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowUp = svg(ArrowUpSvg);
const Download = svg(DownloadSvg);
const TrendingDown = svg(TrendingDownSvg);

// ============= TYPES =============

const Segment = Schema.Literals(["all", "web", "ios", "android"]);
type Segment = typeof Segment.Type;
const isSegment = Schema.is(Segment);

const FunnelWindow = Schema.Literals(["7d", "30d", "90d"]);
type FunnelWindow = typeof FunnelWindow.Type;

const FunnelWindowControl = makeSegmentedControl({ value: FunnelWindow });

interface FunnelStage {
  readonly color: keyof typeof barColors;
  readonly label: string;
  // Users entering this stage over 30 days, per segment.
  readonly users: Record<Segment, number>;
}

interface Cohort {
  readonly label: string;
  readonly size: number;
  // Retention % by week index (week 0 = 100 by definition).
  readonly retention: readonly number[];
}

interface Kpi {
  readonly label: string;
  readonly value: string;
  readonly delta: number;
}

// ============= STYLES =============

const styles = stylex.create({
  funnel: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-3"],
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  stage: {
    display: "grid",
    gridTemplateColumns: "110px minmax(0, 1fr)",
    columnGap: spacingVars["--spacing-2"],
    alignItems: "center",
  },
  bar: {
    height: 28,
    borderRadius: radiusVars["--radius-inner"],
  },
  stageFigures: { gridColumn: "2" },
  // Each step draws its own leading rule, centered in the column gap. The
  // step that starts a row draws it outside the grid, where the clip hides
  // it. `--spacing-3` must match the grid's `gap: 3`.
  stepGrid: { overflowX: "clip" },
  step: {
    borderInlineStartWidth: 1,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    marginInlineStart: `calc(${spacingVars["--spacing-3"]} / -2)`,
    paddingInlineStart: `calc(${spacingVars["--spacing-3"]} / 2)`,
  },
});

const barColors = stylex.create({
  blue: { backgroundColor: dataVars["--color-data-categorical-blue"] },
  teal: { backgroundColor: dataVars["--color-data-categorical-teal"] },
  green: { backgroundColor: dataVars["--color-data-categorical-green"] },
  orange: { backgroundColor: dataVars["--color-data-categorical-orange"] },
  purple: { backgroundColor: dataVars["--color-data-categorical-purple"] },
});

const classOf = (...style: readonly stylex.StyleXStyles[]) =>
  stylex.props(...style).className ?? "";

// ============= DATA =============

// Window multipliers applied to the base (30d) stage counts.
const WINDOW_FACTOR: Record<FunnelWindow, number> = {
  "7d": 0.24,
  "30d": 1,
  "90d": 3.1,
};

const FUNNEL_STAGES: readonly FunnelStage[] = [
  {
    color: "blue",
    label: "Visited site",
    users: { all: 128_400, web: 82_600, ios: 27_300, android: 18_500 },
  },
  {
    color: "teal",
    label: "Signed up",
    users: { all: 41_200, web: 24_800, ios: 9600, android: 6800 },
  },
  {
    color: "green",
    label: "Activated",
    users: { all: 22_600, web: 12_900, ios: 5900, android: 3800 },
  },
  {
    color: "orange",
    label: "Subscribed",
    users: { all: 9100, web: 5100, ios: 2600, android: 1400 },
  },
  {
    color: "purple",
    label: "Retained 30d",
    users: { all: 6300, web: 3600, ios: 1850, android: 850 },
  },
];

// Weekly stage-conversion rates, in percent.
const TREND = [
  { label: "W1", signup: 30.1, activate: 52.4, subscribe: 38.2 },
  { label: "W2", signup: 31.4, activate: 54.1, subscribe: 36.9 },
  { label: "W3", signup: 29.2, activate: 51.2, subscribe: 39.8 },
  { label: "W4", signup: 32.6, activate: 55.8, subscribe: 37.1 },
  { label: "W5", signup: 28.4, activate: 53.6, subscribe: 40.4 },
  { label: "W6", signup: 31.8, activate: 56.2, subscribe: 38.3 },
  { label: "W7", signup: 33.5, activate: 54.3, subscribe: 44.6 },
  { label: "W8", signup: 30.2, activate: 57.1, subscribe: 42.1 },
  { label: "W9", signup: 34.1, activate: 48.9, subscribe: 37.4 },
  { label: "W10", signup: 29.6, activate: 46.2, subscribe: 35.2 },
  { label: "W11", signup: 32.9, activate: 50.4, subscribe: 38.9 },
  { label: "W12", signup: 35.4, activate: 55.6, subscribe: 41.3 },
  { label: "W13", signup: 31.1, activate: 57.3, subscribe: 39.2 },
  { label: "W14", signup: 33.8, activate: 54.8, subscribe: 42.8 },
  { label: "W15", signup: 41.2, activate: 49.6, subscribe: 40.1 },
  { label: "W16", signup: 38.6, activate: 47.8, subscribe: 36.4 },
  { label: "W17", signup: 30.4, activate: 53.2, subscribe: 39.7 },
  { label: "W18", signup: 26.8, activate: 44.1, subscribe: 34.2 },
  { label: "W19", signup: 31.9, activate: 51.7, subscribe: 38.1 },
  { label: "W20", signup: 34.7, activate: 56.4, subscribe: 41.9 },
  { label: "W21", signup: 32.2, activate: 58.2, subscribe: 44.2 },
  { label: "W22", signup: 36.1, activate: 55.1, subscribe: 40.6 },
  { label: "W23", signup: 33.4, activate: 59.4, subscribe: 43.8 },
  { label: "W24", signup: 37.2, activate: 56.8, subscribe: 46.1 },
  { label: "W25", signup: 34.9, activate: 60.1, subscribe: 42.7 },
  { label: "W26", signup: 38.4, activate: 58.6, subscribe: 45.3 },
];

const COHORTS: readonly Cohort[] = [
  {
    label: "Apr 6 – Apr 12",
    size: 4820,
    retention: [100, 62, 48, 41, 37, 34, 32, 31],
  },
  {
    label: "Apr 13 – Apr 19",
    size: 5140,
    retention: [100, 64, 50, 43, 39, 36, 34],
  },
  {
    label: "Apr 20 – Apr 26",
    size: 5390,
    retention: [100, 66, 52, 45, 41, 38],
  },
  { label: "Apr 27 – May 3", size: 5610, retention: [100, 63, 49, 42, 38] },
  { label: "May 4 – May 10", size: 5980, retention: [100, 67, 54, 47] },
  { label: "May 11 – May 17", size: 6240, retention: [100, 69, 56] },
  { label: "May 18 – May 24", size: 6510, retention: [100, 71] },
  { label: "May 25 – May 31", size: 6720, retention: [100] },
];

const MAX_WEEKS = 8;

const KPIS: Record<Segment, readonly Kpi[]> = {
  all: [
    { label: "Visit → signup", value: "32.1%", delta: 1.8 },
    { label: "Signup → activation", value: "54.9%", delta: 2.4 },
    { label: "Activation → paid", value: "40.3%", delta: -1.1 },
    { label: "Week-4 retention", value: "43.2%", delta: 3.6 },
  ],
  web: [
    { label: "Visit → signup", value: "30.0%", delta: 1.2 },
    { label: "Signup → activation", value: "52.0%", delta: 1.9 },
    { label: "Activation → paid", value: "39.5%", delta: -0.6 },
    { label: "Week-4 retention", value: "41.8%", delta: 2.9 },
  ],
  ios: [
    { label: "Visit → signup", value: "35.2%", delta: 2.6 },
    { label: "Signup → activation", value: "61.5%", delta: 3.1 },
    { label: "Activation → paid", value: "44.1%", delta: 0.8 },
    { label: "Week-4 retention", value: "47.5%", delta: 4.2 },
  ],
  android: [
    { label: "Visit → signup", value: "36.8%", delta: 2.1 },
    { label: "Signup → activation", value: "55.9%", delta: 1.4 },
    { label: "Activation → paid", value: "36.8%", delta: -2.3 },
    { label: "Week-4 retention", value: "38.4%", delta: -0.9 },
  ],
};

const SEGMENT_LABELS: Record<Segment, string> = {
  all: "All platforms",
  web: "Web",
  ios: "iOS",
  android: "Android",
};

const SEGMENT_OPTIONS = Segment.literals.map((value) => ({
  value,
  label: SEGMENT_LABELS[value],
}));

// One locale on the server and in every browser, so both draw the same text.
const formatCount = (n: number) => n.toLocaleString("en-US");

const funnelOf = (segment: Segment, funnelWindow: FunnelWindow) => {
  const top = FUNNEL_STAGES[0]?.users[segment] ?? 0;
  return FUNNEL_STAGES.map((stage, i) => {
    const users = stage.users[segment];
    const previous = FUNNEL_STAGES[i - 1];
    return {
      ...stage,
      users: Math.round(users * WINDOW_FACTOR[funnelWindow]),
      percentOfTop: (users / top) * 100,
      previous: previous && {
        label: previous.label,
        percent: (users / previous.users[segment]) * 100,
      },
    };
  });
};

type Funnel = ReturnType<typeof funnelOf>;

// ============= MESSAGES =============

const DashboardCohortFunnelMessage = UiSchema.TaggedEnum({
  PickedFunnelWindow: { funnelWindow: FunnelWindow },
  PickedSegment: { segment: Segment },
  PressedExport: {},
});

// ============= CARDS =============

const KpiTile = <M>(h: Html.H<M>, kpi: Kpi) =>
  Card(h, { padding: 4 }).children(
    VStack(h, { gap: 1 }).children(
      Text(h, { type: "label", color: "secondary" }).children(kpi.label),
      HStack(h, { gap: 3 }).children(
        Heading(h, { level: 1, accessibilityLevel: 2 }).children(kpi.value),
        HStack(h, { gap: 1, vAlign: "center" }).children(
          kpi.delta >= 0
            ? Icon(h, { icon: ArrowUp, size: "xsm", color: "success" })
            : Icon(h, { icon: ArrowDown, size: "xsm", color: "error" }),
          Text(h, { type: "supporting", color: "secondary" }).children(
            `${kpi.delta >= 0 ? "+" : ""}${kpi.delta.toFixed(1)} pts vs. prior`,
          ),
        ),
      ),
    ),
  );

const ConversionFunnel = <M>(h: Html.H<M>, funnel: Funnel) =>
  h.ul.class(classOf(styles.funnel)).children(
    ...funnel.map((stage) =>
      h.li.class(classOf(styles.stage)).children(
        Text(h, { type: "supporting", color: "secondary" }).children(
          stage.label,
        ),
        h.div
          .class(classOf(styles.bar, barColors[stage.color]))
          .style({ width: `${String(stage.percentOfTop)}%` })
          .attr("aria-hidden", "true"),
        Text(h, {
          type: "supporting",
          color: "secondary",
          hasTabularNumbers: true,
          xstyle: styles.stageFigures,
        }).children(
          [
            `${formatCount(stage.users)} users`,
            `${stage.percentOfTop.toFixed(1)}% of top`,
            ...(stage.previous
              ? [`${stage.previous.percent.toFixed(1)}% from previous step`]
              : []),
          ].join(" · "),
        ),
      ),
    ),
  );

const FunnelSteps = <M>(h: Html.H<M>, funnel: Funnel) =>
  Grid(h, {
    columns: { minWidth: 200, repeat: "fit" },
    gap: 3,
    xstyle: styles.stepGrid,
  }).children(
    ...funnel.map(({ label, previous }) => {
      if (!previous) return undefined;
      const drop = 100 - previous.percent;
      return VStack(h, { gap: 1, xstyle: styles.step }).children(
        Text(h, { type: "label", color: "secondary" }).children(
          `${previous.label} → ${label}`,
        ),
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Heading(h, { level: 2, accessibilityLevel: 3 }).children(
            `${previous.percent.toFixed(1)}%`,
          ),
          Token(h, {
            size: "sm",
            color: drop >= 55 ? "red" : "green",
            icon: Icon(h, {
              icon: TrendingDown,
              size: "xsm",
              color: "inherit",
            }),
            label: `-${drop.toFixed(0)}%`,
          }),
        ),
      );
    }),
  );

const ratePercent = numberFormat({
  style: "unit",
  unit: "percent",
  minimumFractionDigits: 1,
});

const ConversionTrend = <M>(h: Html.H<M>) =>
  Chart(h, {
    key: "conversion-trend",
    props: {
      data: TREND,
      xKey: "label",
      series: [
        line("signup", {
          label: "Visit → signup",
          color: dataVars["--color-data-categorical-blue"],
          strokeWidth: 1.5,
          formatValue: ratePercent,
        }),
        line("activate", {
          label: "Signup → activation",
          color: dataVars["--color-data-categorical-green"],
          strokeWidth: 1.5,
          formatValue: ratePercent,
        }),
        line("subscribe", {
          label: "Activation → paid",
          color: dataVars["--color-data-categorical-orange"],
          strokeWidth: 1.5,
          formatValue: ratePercent,
        }),
      ],
      height: 260,
      yDomain: [0, 80],
      grid: {},
      axes: [
        { position: "bottom", maxTicks: 6 },
        {
          position: "left",
          formatTick: numberFormat({ style: "unit", unit: "percent" }),
        },
      ],
      tooltip: true,
      legend: true,
    },
  });

// ============= COHORT RETENTION =============

// Green is sticky, red is leaky.
const retentionColor = (percent: number): TokenColor => {
  if (percent >= 70) return "green";
  if (percent >= 50) return "teal";
  if (percent >= 40) return "yellow";
  if (percent >= 32) return "orange";
  return "red";
};

const RETENTION_KEY: readonly {
  readonly color: TokenColor;
  readonly label: string;
}[] = [
  { color: "red", label: "< 32%" },
  { color: "orange", label: "32–40%" },
  { color: "yellow", label: "40–50%" },
  { color: "teal", label: "50–70%" },
  { color: "green", label: "≥ 70%" },
];

const cohortColumns = <M>(h: Html.H<M>): readonly TableColumn<Cohort, M>[] => [
  {
    key: "label",
    header: "Cohort",
    width: pixel(150),
    renderCell: (item) =>
      Text(h, { type: "body", weight: "semibold" }).children(item.label),
  },
  {
    key: "size",
    header: "Users",
    width: pixel(90),
    renderCell: (item) =>
      Text(h, { type: "body", color: "secondary" }).children(
        formatCount(item.size),
      ),
  },
  ...Array.from({ length: MAX_WEEKS }, (_, week) => ({
    key: `w${String(week)}`,
    header: `W${String(week)}`,
    width: pixel(80),
    renderCell: (item: Cohort) => {
      const percent = item.retention[week];
      return percent === undefined
        ? Text(h, { type: "supporting", color: "secondary" }).children("—")
        : Token(h, {
            size: "sm",
            color: retentionColor(percent),
            label: `${String(percent)}%`,
          });
    },
  })),
];

const CohortRetention = <M>(h: Html.H<M>) =>
  Card(h, { padding: 6 }).children(
    Table(h, {
      data: COHORTS,
      columns: cohortColumns(h),
      idKey: "label",
      density: "balanced",
      dividers: "rows",
    }),
    HStack(h, {
      gap: 4,
      vAlign: "center",
      wrap: "wrap",
      paddingBlockStart: 8,
    }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        "Retention:",
      ),
      HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
        ...RETENTION_KEY.map(({ color, label }) =>
          Token(h, { size: "sm", color, label }),
        ),
      ),
    ),
  );

// ============= MAIN =============

const SectionHeading = <M>(h: Html.H<M>, title: string, hint: string) =>
  VStack(h).children(
    Heading(h, { level: 2 }).children(title),
    Text(h, { type: "supporting", color: "secondary" }).children(hint),
  );

export const DashboardCohortFunnel = Html.component({
  name: "DashboardCohortFunnel",
  model: Schema.Struct({ segment: Segment, funnelWindow: FunnelWindow }),
  message: DashboardCohortFunnelMessage,
}).make({
  init: () => ({ segment: "all" as const, funnelWindow: "30d" as const }),
  update: {
    PickedFunnelWindow: ($, { funnelWindow }) => $.evolve({ funnelWindow }),
    PickedSegment: ($, { segment }) => $.evolve({ segment }),
    // Demo only: replace this toast with the call that performs the action.
    PressedExport: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: this funnel and cohort report would export here",
          uniqueID: "export-funnel",
        }),
      ),
  },
  view: (h, { segment, funnelWindow }) => {
    const funnel = funnelOf(segment, funnelWindow);
    const visitors = funnel[0]?.users ?? 0;
    const endToEnd = funnel.at(-1)?.percentOfTop ?? 0;
    return Layout(h, {
      height: "fill",
      padding: 4,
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
            Heading(h, { level: 1 }).children("Funnel & cohort analytics"),
            Text(h, { type: "supporting", color: "secondary" }).children(
              `${formatCount(visitors)} visitors · ${endToEnd.toFixed(1)}% end-to-end conversion`,
            ),
          ),
          HStack(h, { gap: 2, wrap: "wrap" }).children(
            FunnelWindowControl(
              h,
              {
                key: "funnel-window",
                label: "Funnel window",
                props: { value: funnelWindow },
                onEmit: {
                  Picked: ({ value }) =>
                    DashboardCohortFunnelMessage.PickedFunnelWindow({
                      funnelWindow: value,
                    }),
                },
              },
              FunnelWindow.literals.map((value) => ({ value, label: value })),
            ),
            Selector(h, {
              key: "segment",
              label: "Segment",
              isLabelHidden: true,
              props: { items: SEGMENT_OPTIONS, value: segment },
              onEmit: {
                Picked: ({ value }) =>
                  isSegment(value)
                    ? DashboardCohortFunnelMessage.PickedSegment({
                        segment: value,
                      })
                    : undefined,
              },
            }),
            Button(h, {
              label: "Export",
              variant: "secondary",
              icon: Icon(h, { icon: Download, size: "sm" }),
              onPress: DashboardCohortFunnelMessage.PressedExport(),
            }),
          ),
        ),
      ),
      content: LayoutContent(h, { role: "main" }).children(
        VStack(h, { gap: 10 }).children(
          VStack(h, { gap: 4 }).children(
            Grid(h, {
              columns: { minWidth: 240, repeat: "fit" },
              gap: 3,
            }).children(...KPIS[segment].map((kpi) => KpiTile(h, kpi))),
            Card(h, { padding: 6 }).children(
              VStack(h, { gap: 6 }).children(
                SectionHeading(
                  h,
                  "Conversion funnel",
                  `${SEGMENT_LABELS[segment]} · ${funnelWindow}`,
                ),
                ConversionFunnel(h, funnel),
                Divider(h),
                FunnelSteps(h, funnel),
              ),
            ),
            Card(h, { padding: 6 }).children(
              VStack(h, { gap: 6 }).children(
                SectionHeading(
                  h,
                  "Conversion over time",
                  `Stage conversion rates · trailing ${String(TREND.length)} weeks`,
                ),
                ConversionTrend(h),
              ),
            ),
          ),
          Divider(h),
          VStack(h, { gap: 6 }).children(
            SectionHeading(
              h,
              "Weekly retention cohorts",
              "Signup week × weeks since signup",
            ),
            CohortRetention(h),
          ),
        ),
      ),
    });
  },
});
