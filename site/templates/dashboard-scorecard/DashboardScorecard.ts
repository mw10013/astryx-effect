import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import {
  colorVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { compactNumber, numberFormat } from "astryx-effect/chartFormat.ts";
import { area, line } from "astryx-effect/chartMarks.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowDown as ArrowDownSvg,
  ArrowRight as ArrowRightSvg,
  ArrowUp as ArrowUpSvg,
  Download as DownloadSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowRight = svg(ArrowRightSvg);
const ArrowUp = svg(ArrowUpSvg);
const Download = svg(DownloadSvg);

const NARROW_QUERY = "(max-width: 1024px)";

const Period = Schema.Literals(["WoW", "MoM", "QoQ"]);
type Period = typeof Period.Type;

// ============= STATUS =============

/** Astryx's red, amber and green, by the color each draws in. */
type Rag = "success" | "warning" | "error";

const ragFor = (deltaPct: number, higherIsBetter: boolean): Rag => {
  const isFavorable = higherIsBetter ? deltaPct >= 0 : deltaPct <= 0;
  const magnitude = Math.abs(deltaPct);
  if (isFavorable) return magnitude >= 1 ? "success" : "warning";
  return magnitude >= 3 ? "error" : "warning";
};

const okrRag = (pct: number): Rag => {
  if (pct >= 90) return "success";
  return pct >= 70 ? "warning" : "error";
};

// ============= SCORECARD DATA =============

interface Kpi {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  /** Percent change per period. */
  readonly delta: Record<Period, number>;
  /** Whether an increase is good (revenue) or bad (churn, cost). */
  readonly higherIsBetter: boolean;
}

const KPIS: readonly Kpi[] = [
  {
    key: "revenue",
    label: "Net revenue",
    value: "$4.82M",
    delta: { WoW: 2.4, MoM: 6.1, QoQ: 14.3 },
    higherIsBetter: true,
  },
  {
    key: "arr",
    label: "ARR",
    value: "$58.1M",
    delta: { WoW: 1.1, MoM: 3.8, QoQ: 11.2 },
    higherIsBetter: true,
  },
  {
    key: "nrr",
    label: "Net revenue retention",
    value: "112%",
    delta: { WoW: 0.3, MoM: -0.8, QoQ: 2.1 },
    higherIsBetter: true,
  },
  {
    key: "churn",
    label: "Gross churn",
    value: "1.9%",
    delta: { WoW: 0.4, MoM: 1.6, QoQ: -0.7 },
    higherIsBetter: false,
  },
  {
    key: "cac",
    label: "CAC payback",
    value: "14.2 mo",
    delta: { WoW: -0.2, MoM: -3.4, QoQ: -8.1 },
    higherIsBetter: false,
  },
  {
    key: "nps",
    label: "NPS",
    value: "48",
    delta: { WoW: 1, MoM: 4, QoQ: 6 },
    higherIsBetter: true,
  },
];

// ============= OKR / GOAL ATTAINMENT =============

interface Okr {
  readonly objective: string;
  readonly owner: string;
  readonly title: string;
  readonly actual: number;
  readonly target: number;
  readonly unit: string;
}

const OKRS: readonly Okr[] = [
  {
    objective: "Reach $60M ARR",
    owner: "Dana Whitfield",
    title: "CRO",
    actual: 58.1,
    target: 60,
    unit: "M",
  },
  {
    objective: "Expand into 3 new enterprise verticals",
    owner: "Marcus Lin",
    title: "VP Sales",
    actual: 2,
    target: 3,
    unit: "",
  },
  {
    objective: "Ship AI copilot GA",
    owner: "Priya Raman",
    title: "VP Product",
    actual: 82,
    target: 100,
    unit: "%",
  },
  {
    objective: "Improve gross margin to 78%",
    owner: "Tom Okafor",
    title: "CFO",
    actual: 75.4,
    target: 78,
    unit: "%",
  },
];

const attainment = ({ actual, target }: Okr) => (actual / target) * 100;

const OKR_SUMMARY = `${String(OKRS.filter((okr) => attainment(okr) >= 90).length)} of ${String(OKRS.length)} on track`;

// ============= TREND DATA (period-over-period) =============

const makeTrend = (
  base: number,
  growth: number,
  priorGap: number,
  wobble: number,
) =>
  Array.from({ length: 12 }, (_, i) => {
    const drift = base * (1 + (growth * i) / 11);
    const wave = Math.sin(i * 1.3) * base * wobble;
    return {
      week: `W${String(i + 1)}`,
      current: Math.round(drift + wave),
      prior: Math.round((drift + wave) * (1 - priorGap)),
    };
  });

interface Trend {
  readonly title: string;
  /** `k` counts thousands. */
  readonly unit: "k" | "%";
  readonly color: string;
  /** Left out, an area's axis starts at 0 on its own. */
  readonly yDomain?: readonly [number, number];
  readonly data: ReturnType<typeof makeTrend>;
}

const TRENDS: readonly Trend[] = [
  {
    title: "Net revenue",
    unit: "k",
    color: dataVars["--color-data-categorical-blue"],
    data: makeTrend(980, 0.24, 0.12, 0.03),
  },
  {
    title: "Qualified pipeline",
    unit: "k",
    color: dataVars["--color-data-categorical-green"],
    data: makeTrend(3200, 0.31, 0.18, 0.05),
  },
  {
    title: "Activation rate",
    unit: "%",
    color: dataVars["--color-data-categorical-purple"],
    yDomain: [0, 60],
    data: makeTrend(42, 0.28, 0.09, 0.04),
  },
  {
    title: "Support CSAT",
    unit: "%",
    color: dataVars["--color-data-categorical-orange"],
    yDomain: [0, 100],
    data: makeTrend(88, 0.06, 0.03, 0.02),
  },
];

// ============= AUTO-GENERATED NARRATIVE =============

type CalloutStatus = "success" | "warning" | "info";

interface Callout {
  readonly status: CalloutStatus;
  readonly title: string;
  readonly detail: string;
}

const NARRATIVE: Record<Period, readonly Callout[]> = {
  WoW: [
    {
      status: "success",
      title: "Net revenue up 2.4% week-over-week",
      detail:
        "Driven by three enterprise renewals closing early in the East region; expansion ARR contributed 60% of the lift.",
    },
    {
      status: "warning",
      title: "Gross churn ticked up 0.4 points",
      detail:
        "Two mid-market logos churned on price; both flagged in QBRs last month. Save-play in motion for the remaining at-risk cohort.",
    },
    {
      status: "info",
      title: "CAC payback holding at 14.2 months",
      detail:
        "Paid acquisition efficiency steady; the shift toward partner-sourced pipeline is starting to show in blended CAC.",
    },
  ],
  MoM: [
    {
      status: "success",
      title: "Revenue accelerating: +6.1% month-over-month",
      detail:
        "Second consecutive month of accelerating growth. New-logo bookings and expansion both above plan; net-new pipeline covers 3.2x of next quarter target.",
    },
    {
      status: "warning",
      title: "NRR dipped 0.8 points to 112%",
      detail:
        "A seasonal downgrade cycle in the SMB segment pulled retention down slightly. Enterprise NRR remains above 120%.",
    },
    {
      status: "success",
      title: "CAC payback improved 3.4 points",
      detail:
        "Sales efficiency gains from the new SDR playbook are compounding; payback now inside the 15-month board target.",
    },
  ],
  QoQ: [
    {
      status: "success",
      title: "Strong quarter: revenue +14.3%, ARR +11.2%",
      detail:
        "Best quarter on record for net-new ARR. Two of three new verticals landed anchor customers; the AI copilot beta is converting at 2x the baseline trial rate.",
    },
    {
      status: "success",
      title: "Churn down 0.7 points quarter-over-quarter",
      detail:
        "Retention initiatives launched in Q1 are paying off; gross churn at a two-year low and NRR up 2.1 points.",
    },
    {
      status: "warning",
      title: "Gross margin at 75.4%, short of the 78% goal",
      detail:
        "Infrastructure cost from the AI copilot GA ramp is the primary drag. Finance projects margin recovery once usage-based pricing lands next quarter.",
    },
  ],
};

const PERIOD_SUBTITLE: Record<Period, string> = {
  WoW: "Week of Jun 23 – Jun 29, 2026 vs. prior week",
  MoM: "June 2026 vs. May 2026",
  QoQ: "Q2 2026 vs. Q1 2026",
};

const CALLOUT_ICON = {
  success: { icon: "success", color: "success", label: "Positive" },
  warning: { icon: "warning", color: "warning", label: "Needs attention" },
  info: { icon: "info", color: "accent", label: "Context" },
} as const satisfies Record<CalloutStatus, unknown>;

// ============= STYLES =============

const MEDIUM = "@media (min-width: 768px) and (max-width: 1199.98px)";
const LARGE = "@media (min-width: 1200px)";
const PHONE = "@media (not (min-width: 768px))";

const styles = stylex.create({
  // Anchors the page to the viewport height, as Astryx's `height="fill"`.
  fillViewport: { minHeight: "100dvh" },
  // Deepens the bottom gutter so the last section doesn't butt against the
  // edge. Bleed children read the container variable, so it follows.
  contentBottomPad: {
    paddingBlockEnd: spacingVars["--spacing-10"],
    "--container-padding-block-end": spacingVars["--spacing-10"],
  },
  // Six tiles in 2 columns, or 3 when large. On a phone a tile is at least
  // five times the value's type size plus its inset, so a narrow screen or a
  // larger text size falls back to one tile per row. The `Grid` port writes
  // its columns inline, where these tiers can't override them.
  scorecard: {
    display: "grid",
    gap: spacingVars["--spacing-2"],
    gridTemplateColumns: {
      default: `repeat(auto-fit, minmax(min(100%, max(calc(5 * ${typeScaleVars["--text-heading-2-size"]} + 2 * ${spacingVars["--spacing-5"]}), calc(50% - ${spacingVars["--spacing-2"]} / 2))), 1fr))`,
      [MEDIUM]: "repeat(2, 1fr)",
      [LARGE]: "repeat(3, 1fr)",
    },
  },
  // On a phone the change moves under the value when both don't fit.
  valueRow: { flexWrap: { default: null, [PHONE]: "wrap" } },
});

const classOf = (...styled: readonly stylex.StyleXStyles[]) =>
  stylex.props(...styled).className ?? "";

const Fill = <M>(h: Html.H<M>, ...children: View.Input<M>[]) =>
  h.div.class(classOf(...stackItem({ size: "fill" }))).children(...children);

// ============= SECTIONS =============

const SectionHeading = <M>(h: Html.H<M>, title: string, hint: string) =>
  HStack(h, { hAlign: "between", vAlign: "center", gap: 3 }).children(
    Heading(h, { level: 2 }).children(title),
    Text(h, { type: "supporting", color: "secondary" }).children(hint),
  );

const ScorecardTile = <M>(h: Html.H<M>, kpi: Kpi, period: Period) => {
  const deltaPct = kpi.delta[period];
  return Card(h, { padding: 5 }).children(
    VStack(h, { gap: 1 }).children(
      Text(h, { type: "label", color: "secondary" }).children(kpi.label),
      HStack(h, {
        gap: 4,
        vAlign: "center",
        xstyle: styles.valueRow,
      }).children(
        Heading(h, { level: 2, accessibilityLevel: 3 }).children(kpi.value),
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { type: "body", color: "secondary" }).children(
            `${deltaPct > 0 ? "+" : ""}${deltaPct.toFixed(1)}%`,
          ),
          Icon(h, {
            icon:
              deltaPct === 0 ? ArrowRight : deltaPct < 0 ? ArrowDown : ArrowUp,
            size: "xsm",
            color: ragFor(deltaPct, kpi.higherIsBetter),
          }),
        ),
      ),
    ),
  );
};

const OkrRow = <M>(h: Html.H<M>, okr: Okr) => {
  const pct = Math.round(attainment(okr));
  return VStack(h, { gap: 2 }).children(
    HStack(h, { hAlign: "between", vAlign: "center", gap: 3 }).children(
      Fill(
        h,
        Heading(h, { level: 4, accessibilityLevel: 3 }).children(okr.objective),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `${String(pct)}%`,
      ),
    ),
    ProgressBar(h, {
      key: okr.objective,
      label: okr.objective,
      isLabelHidden: true,
      variant: okrRag(pct),
      props: { value: okr.actual, max: okr.target },
    }),
    HStack(h, { hAlign: "between", vAlign: "center", gap: 4 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Avatar(h, { key: okr.owner, size: "sm", name: okr.owner }),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${okr.owner} · ${okr.title}`,
        ),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `${String(okr.actual)}${okr.unit} / ${String(okr.target)}${okr.unit} target`,
      ),
    ),
  );
};

const TrendChart = <M>(h: Html.H<M>, trend: Trend) => {
  const isThousands = trend.unit === "k";
  const scale = isThousands ? 1000 : 1;
  const latest = trend.data.at(-1) ?? { current: 0, prior: 1 };
  const deltaPct = Math.round((latest.current / latest.prior - 1) * 100);
  const formatValue = isThousands
    ? numberFormat({ notation: "compact", maximumSignificantDigits: 4 })
    : numberFormat({ style: "unit", unit: "percent" });
  const current = { label: "Current", color: trend.color, formatValue };
  return Card(h, { padding: 5 }).children(
    VStack(h, { gap: 6 }).children(
      HStack(h, {
        hAlign: "between",
        vAlign: "center",
        gap: 2,
        wrap: "wrap",
      }).children(
        HStack(h, { gap: 2 }).children(
          Heading(h, { level: 3 }).children(trend.title),
          Heading(h, { level: 3, color: "secondary" }).children(
            `${latest.current.toLocaleString("en-US")}${trend.unit}`,
          ),
        ),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${deltaPct >= 0 ? "+" : ""}${String(deltaPct)}% vs prior`,
        ),
      ),
      Chart(h, {
        key: trend.title,
        props: {
          data: trend.data.map((point) => ({
            week: point.week,
            current: point.current * scale,
            prior: point.prior * scale,
          })),
          xKey: "week",
          series: [
            isThousands
              ? area("current", { ...current, gradient: true, opacity: 0.3 })
              : line("current", current),
            line("prior", {
              label: "Prior",
              color: colorVars["--color-text-secondary"],
              strokeWidth: 1,
              formatValue,
            }),
          ],
          height: 200,
          yDomain: trend.yDomain,
          grid: {},
          axes: [
            { position: "bottom", maxTicks: 4 },
            { position: "left", formatTick: compactNumber },
          ],
          tooltip: true,
          legend: true,
        },
      }),
    ),
  );
};

const Narrative = <M>(h: Html.H<M>, period: Period) =>
  VStack(h, { gap: 6 }).children(
    SectionHeading(h, "What changed & why", "AI summary"),
    VStack(h, { gap: 2 }).children(
      NARRATIVE[period].map((callout) =>
        Card(h, { padding: 5 }).children(
          HStack(h, { gap: 3, vAlign: "start" }).children(
            Icon(h, { ...CALLOUT_ICON[callout.status], size: "md" }),
            Fill(
              h,
              VStack(h, { gap: 1 }).children(
                Heading(h, { level: 4, accessibilityLevel: 3 }).children(
                  callout.title,
                ),
                Text(h, { type: "body", color: "secondary" }).children(
                  callout.detail,
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );

// ============= MAIN =============

const PeriodControl = makeSegmentedControl({ value: Period });

const DashboardScorecardMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  PickedPeriod: { value: Period },
  PressedExport: {},
});

export const DashboardScorecard = Html.component({
  name: "DashboardScorecard",
  model: Schema.Struct({
    // Narrow first: the server render reads well at every width, and the
    // browser then reports its own.
    isNarrow: Schema.Boolean,
    period: Period,
  }),
  message: DashboardScorecardMessage,
}).make({
  init: () => ({ isNarrow: true, period: "WoW" as const }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    PickedPeriod: ($, { value }) => $.evolve({ period: value }),
    // Demo only: replace this toast with the call that performs the action.
    PressedExport: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: this review would export here",
          uniqueID: "export-review",
        }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      DashboardScorecardMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, { isNarrow, period }) => {
    const header = LayoutHeader(
      h,
      { padding: 6, hasDivider: true },
      HStack(h, {
        gap: 3,
        vAlign: "center",
        hAlign: "between",
        wrap: "wrap",
      }).children(
        VStack(h, { gap: 1 }).children(
          Heading(h, { level: 1 }).children("Weekly Business Review"),
          HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
            Text(h, { type: "body", color: "secondary" }).children(
              PERIOD_SUBTITLE[period],
            ),
            HStack(h, { gap: 2, vAlign: "center" }).children(
              Text(h, { type: "body", color: "secondary" }).children(
                "· Generated",
              ),
              Timestamp(h, {
                value: "2026-06-30T08:00:00Z",
                format: "date",
                timezoneID: "UTC",
                type: "body",
                color: "secondary",
              }),
            ),
          ),
        ),
        HStack(h, { gap: 3, wrap: "wrap" }).children(
          PeriodControl(
            h,
            {
              label: "Comparison period",
              props: { value: period },
              onEmit: {
                Picked: ({ value }) =>
                  DashboardScorecardMessage.PickedPeriod({ value }),
              },
            },
            Period.literals.map((value) => ({ value, label: value })),
          ),
          Button(h, {
            label: "Export",
            variant: "secondary",
            icon: Icon(h, { icon: Download, size: "sm" }),
            onPress: DashboardScorecardMessage.PressedExport(),
          }),
        ),
      ),
    );

    const content = LayoutContent(h, {
      role: "main",
      padding: 6,
      xstyle: styles.contentBottomPad,
    }).children(
      VStack(h, { gap: 10 }).children(
        // Narrow: the end rail folds in here.
        isNarrow && Narrative(h, period),
        VStack(h, { gap: 6 }).children(
          SectionHeading(h, "Scorecards", "Performance metrics"),
          h.div
            .class(classOf(styles.scorecard))
            .children(KPIS.map((kpi) => ScorecardTile(h, kpi, period))),
        ),
        VStack(h, { gap: 6 }).children(
          SectionHeading(h, "Goal attainment", OKR_SUMMARY),
          VStack(h, { gap: 6 }).children(
            OKRS.flatMap((okr, i) => [i > 0 && Divider(h), OkrRow(h, okr)]),
          ),
        ),
        VStack(h, { gap: 6 }).children(
          SectionHeading(
            h,
            "Trends",
            "Current vs. prior period · trailing 12 weeks",
          ),
          Grid(h, {
            columns: { minWidth: 330, repeat: "fit", max: TRENDS.length },
            gap: 3,
          }).children(TRENDS.map((trend) => TrendChart(h, trend))),
        ),
      ),
    );

    return Layout(h, {
      height: "fill",
      xstyle: styles.fillViewport,
      contentWidth: 1440,
      header,
      content,
      end: isNarrow
        ? undefined
        : LayoutPanel(h, {
            width: 400,
            padding: 6,
            hasDivider: true,
            role: "complementary",
            label: "What changed and why",
          }).children(Narrative(h, period)),
    });
  },
});
