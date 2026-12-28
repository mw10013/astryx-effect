import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge, type BadgeVariant } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Chart } from "astryx-effect/Chart.ts";
import { line } from "astryx-effect/chartMarks.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { Section } from "astryx-effect/Section.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { proportional, Table, type TableColumn } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  CircleCheck as CircleCheckSvg,
  Download as DownloadSvg,
  Flag as FlagSvg,
  TriangleAlert as TriangleAlertSvg,
} from "lucide-static";

const CircleCheck = svg(CircleCheckSvg);
const Download = svg(DownloadSvg);
const Flag = svg(FlagSvg);
const TriangleAlert = svg(TriangleAlertSvg);

// Heroicons' solid `StopIcon`: Lucide's square is an outline.
const Stop = svg(
  '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clip-rule="evenodd" /></svg>',
);

// ============= TYPES =============

const Phase = Schema.Literals(["all", "build", "beta", "ga"]);
type Phase = typeof Phase.Type;
type ReleasePhase = Exclude<Phase, "all">;

type Rag = "onTrack" | "atRisk" | "blocked";

interface Milestone {
  readonly id: string;
  readonly name: string;
  readonly phase: ReleasePhase;
  readonly startDay: number;
  readonly endDay: number;
  readonly status: Rag;
  readonly dateLabel: string;
}

interface Workstream {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
  readonly phase: ReleasePhase;
  readonly percent: number;
  readonly due: string;
  readonly status: Rag;
}

interface Risk {
  readonly id: string;
  readonly title: string;
  readonly workstream: string;
  readonly phase: ReleasePhase;
  readonly severity: Rag;
  readonly owner: string;
  readonly detail: string;
}

// ============= LABELS AND COLORS =============

const PHASE_LABEL: Record<ReleasePhase, string> = {
  build: "Build",
  beta: "Beta",
  ga: "GA",
};

const PHASE_ITEMS = [
  { value: "all", label: "All" },
  { value: "build", label: PHASE_LABEL.build },
  { value: "beta", label: PHASE_LABEL.beta },
  { value: "ga", label: PHASE_LABEL.ga },
] as const;

const RAG_LABEL: Record<Rag, string> = {
  onTrack: "On track",
  atRisk: "At risk",
  blocked: "Blocked",
};

const RAG_BADGE: Record<Rag, BadgeVariant> = {
  onTrack: "green",
  atRisk: "yellow",
  blocked: "red",
};

const RAG_ICON: Record<Rag, Glyph> = {
  onTrack: CircleCheck,
  atRisk: TriangleAlert,
  blocked: TriangleAlert,
};

const dataColors = stylex.create({
  blue: { color: dataVars["--color-data-categorical-blue"] },
  green: { color: dataVars["--color-data-categorical-green"] },
  orange: { color: dataVars["--color-data-categorical-orange"] },
  red: { color: dataVars["--color-data-categorical-red"] },
  neutral: { color: dataVars["--color-data-neutral"] },
});

type DataColor = keyof typeof dataColors;

const RAG_COLOR: Record<Rag, DataColor> = {
  onTrack: "green",
  atRisk: "orange",
  blocked: "red",
};

// ============= DATA =============

const TIMELINE_DAYS = 90;
const TIMELINE_TICKS = [0, 15, 30, 45, 60, 75, 90];
const PROJECT_DAY = 58;

const TASK_STATUS: readonly {
  readonly label: string;
  readonly tasks: number;
  readonly points: number;
  readonly color: DataColor;
}[] = [
  { label: "Closed", tasks: 86, points: 190, color: "blue" },
  { label: "In progress", tasks: 24, points: 58, color: "green" },
  { label: "In review", tasks: 12, points: 24, color: "orange" },
  { label: "Blocked", tasks: 5, points: 22, color: "red" },
  { label: "Planned", tasks: 21, points: 26, color: "neutral" },
];

const MILESTONES: readonly Milestone[] = [
  {
    id: "m1",
    name: "Kickoff & scoping",
    phase: "build",
    startDay: 0,
    endDay: 8,
    status: "onTrack",
    dateLabel: "Apr 1 – Apr 9",
  },
  {
    id: "m2",
    name: "Architecture sign-off",
    phase: "build",
    startDay: 8,
    endDay: 20,
    status: "onTrack",
    dateLabel: "Apr 9 – Apr 21",
  },
  {
    id: "m3",
    name: "Feature complete",
    phase: "build",
    startDay: 20,
    endDay: 44,
    status: "atRisk",
    dateLabel: "Apr 21 – May 15",
  },
  {
    id: "m4",
    name: "Private beta",
    phase: "beta",
    startDay: 44,
    endDay: 62,
    status: "atRisk",
    dateLabel: "May 15 – Jun 2",
  },
  {
    id: "m5",
    name: "Bug bash & hardening",
    phase: "beta",
    startDay: 58,
    endDay: 72,
    status: "blocked",
    dateLabel: "May 29 – Jun 12",
  },
  {
    id: "m6",
    name: "GA readiness review",
    phase: "ga",
    startDay: 72,
    endDay: 82,
    status: "onTrack",
    dateLabel: "Jun 12 – Jun 22",
  },
  {
    id: "m7",
    name: "Public launch",
    phase: "ga",
    startDay: 82,
    endDay: 90,
    status: "onTrack",
    dateLabel: "Jun 22 – Jun 30",
  },
];

const WORKSTREAMS: readonly Workstream[] = [
  {
    id: "w1",
    name: "Core platform",
    owner: "Priya Raman",
    phase: "build",
    percent: 100,
    due: "2026-04-21",
    status: "onTrack",
  },
  {
    id: "w2",
    name: "Data pipeline",
    owner: "Marcus Webb",
    phase: "build",
    percent: 92,
    due: "2026-05-15",
    status: "atRisk",
  },
  {
    id: "w3",
    name: "Web client",
    owner: "Ana Duarte",
    phase: "build",
    percent: 88,
    due: "2026-05-15",
    status: "onTrack",
  },
  {
    id: "w4",
    name: "Beta onboarding",
    owner: "Tom Okafor",
    phase: "beta",
    percent: 64,
    due: "2026-06-02",
    status: "atRisk",
  },
  {
    id: "w5",
    name: "Load & reliability",
    owner: "Dana Whitfield",
    phase: "beta",
    percent: 38,
    due: "2026-06-12",
    status: "blocked",
  },
  {
    id: "w6",
    name: "Docs & enablement",
    owner: "Sofia Marín",
    phase: "ga",
    percent: 55,
    due: "2026-06-22",
    status: "onTrack",
  },
  {
    id: "w7",
    name: "Launch marketing",
    owner: "Kenji Watanabe",
    phase: "ga",
    percent: 41,
    due: "2026-06-22",
    status: "onTrack",
  },
  {
    id: "w8",
    name: "Go-to-market ops",
    owner: "Lena Fischer",
    phase: "ga",
    percent: 30,
    due: "2026-06-30",
    status: "atRisk",
  },
];

const RISKS: readonly Risk[] = [
  {
    id: "r1",
    title: "Load tests failing at 3x target concurrency",
    workstream: "Load & reliability",
    phase: "beta",
    severity: "blocked",
    owner: "Dana Whitfield",
    detail:
      "p99 latency degrades past SLO above 12k concurrent sessions. Root cause traced to connection-pool saturation; fix depends on the data-pipeline retry change landing first.",
  },
  {
    id: "r2",
    title: "Data pipeline backfill slower than planned",
    workstream: "Data pipeline",
    phase: "build",
    severity: "atRisk",
    owner: "Marcus Webb",
    detail:
      "Historical backfill is tracking two days behind. Mitigation: parallelizing the backfill workers; feature-complete date at risk if not recovered this week.",
  },
  {
    id: "r3",
    title: "Beta onboarding email deliverability",
    workstream: "Beta onboarding",
    phase: "beta",
    severity: "atRisk",
    owner: "Tom Okafor",
    detail:
      "Invite emails landing in spam for two enterprise domains. Working with IT to allowlist sending IPs before the private beta opens.",
  },
];

const TOTAL_POINTS = TASK_STATUS.reduce((sum, s) => sum + s.points, 0);
const TOTAL_TASKS = TASK_STATUS.reduce((sum, s) => sum + s.tasks, 0);

const POINTS_LEFT_BY_WEEK = [
  320, 300, 286, 262, 240, 226, 210, 182, 150, 132, 96, 54, 20,
];

const BURNDOWN = POINTS_LEFT_BY_WEEK.map((actual, i) => ({
  week: `W${String(i + 1)}`,
  actual,
  ideal: Math.round(TOTAL_POINTS * (1 - i / (POINTS_LEFT_BY_WEEK.length - 1))),
}));

const PROGRAM_STATUS: Rag =
  (["blocked", "atRisk"] as const).find((status) =>
    WORKSTREAMS.some((w) => w.status === status),
  ) ?? "onTrack";

const byPhase = <T extends { readonly phase: ReleasePhase }>(
  items: readonly T[],
  phase: Phase,
) => (phase === "all" ? items : items.filter((item) => item.phase === phase));

// ============= MESSAGES =============

const DashboardProgressMessage = UiSchema.TaggedEnum({
  PickedPhase: { phase: Phase },
  PressedExport: {},
  RequestedRiskOpen: { id: Schema.String },
  RequestedRiskClose: { id: Schema.String },
});
type DashboardProgressMessage = typeof DashboardProgressMessage.Type;

// ============= STYLES =============

const DONUT_SIZE = 208;
const DONUT_OUTER_RADIUS = 104;
const DONUT_INNER_RADIUS = 70;

const GANTT_ROW_HEIGHT = 44;
const GANTT_LABEL_WIDTH = 168;
const GANTT_LABEL_GUTTER = 24;

const styles = stylex.create({
  contentBottomPad: {
    paddingBlockEnd: spacingVars["--spacing-10"],
  },
  contentColumn: {
    width: "100%",
    maxWidth: 1440,
    marginInline: "auto",
  },
  riskDetail: {
    maxWidth: 320,
  },
  riskTrigger: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "start",
    cursor: "pointer",
    textDecorationLine: "underline",
    textDecorationStyle: "dashed",
    textDecorationColor: colorVars["--color-border-emphasized"],
    textUnderlineOffset: spacingVars["--spacing-0-5"],
  },
  donut: {
    flexShrink: 0,
  },
  gantt: {
    position: "relative",
    paddingBlock: GANTT_LABEL_GUTTER,
    paddingInlineEnd: spacingVars["--spacing-4"],
  },
  ganttPlot: {
    position: "absolute",
    insetBlock: GANTT_LABEL_GUTTER,
    insetInlineStart: GANTT_LABEL_WIDTH,
    insetInlineEnd: spacingVars["--spacing-4"],
  },
  ganttLine: {
    position: "absolute",
    insetBlock: 0,
    borderInlineStartWidth: 1,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
  },
  ganttToday: {
    borderInlineStartStyle: "dashed",
    borderInlineStartColor: dataVars["--color-data-neutral"],
  },
  ganttLineLabel: {
    position: "absolute",
    insetInlineStart: 0,
    transform: "translateX(-50%)",
    whiteSpace: "nowrap",
  },
  aboveLine: { insetBlockEnd: "100%" },
  belowLine: { insetBlockStart: "100%" },
  wideOnly: {
    display: { default: "none", "@media (min-width: 640px)": "block" },
  },
  ganttRows: {
    position: "relative",
    listStyleType: "none",
    margin: 0,
    padding: 0,
  },
  ganttRow: {
    display: "grid",
    gridTemplateColumns: `${String(GANTT_LABEL_WIDTH)}px minmax(0, 1fr)`,
    alignItems: "center",
    minHeight: GANTT_ROW_HEIGHT,
  },
  ganttBar: {
    height: 32,
    borderRadius: 4,
    backgroundColor: "currentColor",
  },
});

const classOf = (...style: readonly stylex.StyleXStyles[]) =>
  stylex.props(...style).className ?? "";

const daysAsPercent = (days: number) =>
  `${String((days / TIMELINE_DAYS) * 100)}%`;

// ============= SHARED PIECES =============

const LegendDot = <M>(h: Html.H<M>, color: DataColor, label: string) =>
  HStack(h, { gap: 2, vAlign: "center" }).children(
    Icon(h, { icon: Stop, size: "xsm", xstyle: dataColors[color] }),
    Text(h, { type: "supporting", color: "secondary" }).children(label),
  );

const SectionHeading = <M>(h: Html.H<M>, title: string, hint: string) =>
  HStack(h, { hAlign: "between", vAlign: "center", gap: 3 }).children(
    Heading(h, { level: 2 }).children(title),
    Text(h, { type: "supporting", color: "secondary" }).children(hint),
  );

const PanelHeading = <M>(h: Html.H<M>, title: string, hint: string) =>
  VStack(h).children(
    Heading(h, { level: 3, accessibilityLevel: 2 }).children(title),
    Text(h, { type: "supporting", color: "secondary" }).children(hint),
  );

const PhaseEmptyState = <M>(h: Html.H<M>, noun: string) =>
  EmptyState(h, {
    title: `No ${noun} in this phase`,
    description: `Switch phases to see other ${noun}.`,
    icon: Icon(h, { icon: Flag, size: "lg" }),
    isCompact: true,
  });

const RagBadge = <M>(h: Html.H<M>, status: Rag) =>
  Badge(h, { variant: RAG_BADGE[status], label: RAG_LABEL[status] });

// ============= PAGE HEADER =============

const PhaseControl = makeSegmentedControl({ value: Phase });

const ProgramHeader = (h: Html.H<DashboardProgressMessage>, phase: Phase) =>
  LayoutHeader(
    h,
    { padding: 6, hasDivider: true },
    HStack(h, {
      gap: 3,
      vAlign: "center",
      hAlign: "between",
      wrap: "wrap",
      xstyle: styles.contentColumn,
    }).children(
      VStack(h, { gap: 1 }).children(
        Heading(h, { level: 1 }).children("Aurora Launch"),
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { type: "body", color: "secondary" }).children("Target GA ·"),
          Timestamp(h, {
            value: "2026-06-30T00:00:00Z",
            format: "date",
            timezoneID: "UTC",
            type: "body",
            color: "secondary",
          }),
          Badge(h, {
            variant: RAG_BADGE[PROGRAM_STATUS],
            label: RAG_LABEL[PROGRAM_STATUS],
            icon: Icon(h, { icon: RAG_ICON[PROGRAM_STATUS], size: "sm" }),
          }),
        ),
      ),
      HStack(h, { gap: 2, wrap: "wrap" }).children(
        PhaseControl(
          h,
          {
            label: "Release phase",
            props: { value: phase },
            onEmit: {
              Picked: ({ value }) =>
                DashboardProgressMessage.PickedPhase({ phase: value }),
            },
          },
          PHASE_ITEMS,
        ),
        Button(h, {
          label: "Export status",
          variant: "secondary",
          icon: Icon(h, { icon: Download, size: "sm" }),
          onPress: DashboardProgressMessage.PressedExport(),
        }),
      ),
    ),
  );

// ============= MILESTONE TIMELINE =============

const GanttChart = <M>(h: Html.H<M>, milestones: readonly Milestone[]) => {
  const verticalLine = (day: number, ...style: stylex.StyleXStyles[]) =>
    h.div
      .class(classOf(styles.ganttLine, ...style))
      .style({ insetInlineStart: daysAsPercent(day) });
  return VStack(h, { gap: 3 }).children(
    h.div
      .class(classOf(styles.gantt))
      .attr("dir", "ltr")
      .children(
        h.div
          .class(classOf(styles.ganttPlot))
          .attr("aria-hidden", "true")
          .children(
            ...TIMELINE_TICKS.map((day, i) =>
              verticalLine(day).children(
                Text(h, {
                  type: "supporting",
                  color: "secondary",
                  xstyle: [
                    styles.ganttLineLabel,
                    styles.belowLine,
                    i % 2 === 1 && styles.wideOnly,
                  ],
                }).children(`D${String(day)}`),
              ),
            ),
            verticalLine(PROJECT_DAY, styles.ganttToday).children(
              Text(h, {
                type: "supporting",
                color: "secondary",
                xstyle: [styles.ganttLineLabel, styles.aboveLine],
              }).children("Today"),
            ),
          ),
        VisuallyHidden(h, { as: "div" }).children(
          `Today is day ${String(PROJECT_DAY)} of ${String(TIMELINE_DAYS)}.`,
        ),
        h.ul
          .class(classOf(styles.ganttRows))
          .attr("role", "list")
          .children(
            ...milestones.map((milestone) =>
              h.li
                .key(milestone.id)
                .class(classOf(styles.ganttRow))
                .children(
                  VStack(h).children(
                    Text(h, { type: "supporting", color: "primary" }).children(
                      milestone.name,
                    ),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(
                      `${milestone.dateLabel} · ${PHASE_LABEL[milestone.phase]}`,
                    ),
                    VisuallyHidden(h).children(RAG_LABEL[milestone.status]),
                  ),
                  h.div
                    .class(
                      classOf(
                        styles.ganttBar,
                        dataColors[RAG_COLOR[milestone.status]],
                      ),
                    )
                    .style({
                      marginInlineStart: daysAsPercent(milestone.startDay),
                      width: daysAsPercent(
                        milestone.endDay - milestone.startDay,
                      ),
                    }),
                ),
            ),
          ),
      ),
    HStack(h, { gap: 4, vAlign: "center", wrap: "wrap" }).children(
      LegendDot(h, RAG_COLOR.onTrack, RAG_LABEL.onTrack),
      LegendDot(h, RAG_COLOR.atRisk, RAG_LABEL.atRisk),
      LegendDot(h, RAG_COLOR.blocked, RAG_LABEL.blocked),
    ),
  );
};

// ============= OVERALL PROGRESS =============

const RING_RADIUS = (DONUT_OUTER_RADIUS + DONUT_INNER_RADIUS) / 2;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const RING_GAP = 2;

const DONUT_ARCS = TASK_STATUS.map(({ color, points }, i) => {
  const before = TASK_STATUS.slice(0, i).reduce((sum, s) => sum + s.points, 0);
  return {
    color,
    length: (points / TOTAL_POINTS) * RING_LENGTH - RING_GAP,
    offset: (before / TOTAL_POINTS) * RING_LENGTH,
  };
});

const TaskProgressDonut = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 8, vAlign: "center", wrap: "wrap" }).children(
    h.svg
      .class(classOf(styles.donut))
      .attrs({
        viewBox: `0 0 ${String(DONUT_SIZE)} ${String(DONUT_SIZE)}`,
        width: String(DONUT_SIZE),
        height: String(DONUT_SIZE),
        "aria-hidden": "true",
      })
      .children(
        ...DONUT_ARCS.map((arc) =>
          h.circle.class(classOf(dataColors[arc.color])).attrs({
            cx: String(DONUT_SIZE / 2),
            cy: String(DONUT_SIZE / 2),
            r: String(RING_RADIUS),
            fill: "none",
            stroke: "currentColor",
            "stroke-width": String(DONUT_OUTER_RADIUS - DONUT_INNER_RADIUS),
            "stroke-dasharray": `${String(arc.length)} ${String(RING_LENGTH)}`,
            "stroke-dashoffset": String(-arc.offset),
            transform: `rotate(-90 ${String(DONUT_SIZE / 2)} ${String(DONUT_SIZE / 2)})`,
          }),
        ),
      ),
    VStack(h, { gap: 2 }).children(
      ...TASK_STATUS.map((status) =>
        VStack(h).children(
          LegendDot(h, status.color, status.label),
          Text(h, {
            type: "supporting",
            color: "secondary",
            hasTabularNumbers: true,
          }).children(
            `${String(Math.round((status.points / TOTAL_POINTS) * 100))}% · ${String(status.points)} pts · ${String(status.tasks)} tasks`,
          ),
        ),
      ),
    ),
  );

// ============= SCOPE BURNDOWN =============

const BurndownChart = <M>(h: Html.H<M>) =>
  Chart(h, {
    key: "burndown",
    props: {
      data: BURNDOWN,
      xKey: "week",
      series: [
        line("actual", {
          label: "Actual remaining",
          color: dataVars["--color-data-categorical-blue"],
        }),
        line("ideal", {
          label: "Ideal burndown",
          color: dataVars["--color-data-neutral"],
          strokeWidth: 1,
        }),
      ],
      height: DONUT_SIZE,
      margin: { top: 16, right: 4 },
      yDomain: [0, TOTAL_POINTS],
      grid: {},
      axes: [{ position: "bottom", maxTicks: 5 }, { position: "left" }],
      tooltip: true,
      legend: true,
    },
  });

// ============= BLOCKERS AND RISKS =============

const RiskTitle = (
  h: Html.H<DashboardProgressMessage>,
  risk: Risk,
  isOpen: boolean,
) =>
  Popover(h, {
    label: risk.title,
    key: risk.id,
    props: { open: isOpen, side: "bottom", align: "start" },
    onEmit: {
      RequestedOpen: () =>
        DashboardProgressMessage.RequestedRiskOpen({ id: risk.id }),
      RequestedClose: () =>
        DashboardProgressMessage.RequestedRiskClose({ id: risk.id }),
      Settled: () => undefined,
    },
    content: VStack(h, { gap: 2, xstyle: styles.riskDetail }).children(
      Text(h, { type: "body", weight: "semibold" }).children(risk.title),
      Text(h, { type: "supporting", color: "secondary" }).children(risk.detail),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Avatar(h, { key: "owner", name: risk.owner, size: "sm" }),
        Text(h, { type: "supporting", color: "secondary" }).children(
          risk.owner,
        ),
      ),
    ),
    view: (popover) =>
      popover
        .trigger({ element: h.button, openOnHover: true })
        .class(classOf(styles.riskTrigger))
        .children(risk.title),
  });

const RisksPanel = (
  h: Html.H<DashboardProgressMessage>,
  risks: readonly Risk[],
  openRiskId: string | null,
) =>
  VStack(h, { gap: 4 }).children(
    PanelHeading(h, "Blockers & risks", "Hover or press a title for detail"),
    risks.length === 0
      ? EmptyState(h, {
          title: "No open blockers or risks",
          description: "Nothing flagged for the selected phase. Keep it up.",
          icon: Icon(h, { icon: CircleCheck, size: "lg", color: "success" }),
          isCompact: true,
        })
      : List(
          h,
          { hasDividers: true },
          risks.map((risk) => ({
            label: RiskTitle(h, risk, risk.id === openRiskId),
            description: `${risk.workstream} · ${PHASE_LABEL[risk.phase]} · ${risk.owner}`,
            endContent: RagBadge(h, risk.severity),
          })),
        ),
  );

// ============= WORKSTREAM TABLE =============

const workstreamColumns = <M>(
  h: Html.H<M>,
): readonly TableColumn<Workstream, M>[] => [
  {
    key: "name",
    header: "Workstream",
    width: proportional(1, { minWidth: 160 }),
    renderCell: (item) =>
      VStack(h, { gap: 0 }).children(
        Text(h, { type: "body", weight: "semibold" }).children(item.name),
        Text(h, { type: "supporting", color: "secondary" }).children(
          PHASE_LABEL[item.phase],
        ),
      ),
  },
  {
    key: "owner",
    header: "Owner",
    width: proportional(1, { minWidth: 160 }),
    renderCell: (item) =>
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Avatar(h, { key: `owner-${item.id}`, name: item.owner, size: "sm" }),
        Text(h, { type: "body" }).children(item.owner),
      ),
  },
  {
    key: "percent",
    header: "% complete",
    width: proportional(2, { minWidth: 200 }),
    renderCell: (item) =>
      VStack(h, { gap: 1 }).children(
        ProgressBar(h, {
          key: `progress-${item.id}`,
          label: `${item.name} progress`,
          isLabelHidden: true,
          props: { value: item.percent, max: 100 },
        }),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${String(item.percent)}%`,
        ),
      ),
  },
  {
    key: "due",
    header: "Due",
    width: proportional(1, { minWidth: 120 }),
    renderCell: (item) =>
      Timestamp(h, { value: item.due, format: "date", timezoneID: "UTC" }),
  },
  {
    key: "status",
    header: "Status",
    width: proportional(1, { minWidth: 120 }),
    renderCell: (item) => RagBadge(h, item.status),
  },
];

// ============= MAIN COMPONENT =============

export const DashboardProgress = Html.component({
  name: "DashboardProgress",
  model: Schema.Struct({
    phase: Phase,
    openRiskId: Schema.NullOr(Schema.String),
  }),
  message: DashboardProgressMessage,
}).make({
  init: () => ({ phase: "all" as const, openRiskId: null }),
  update: {
    PickedPhase: ($, { phase }) => $.evolve({ phase }),
    // Demo only: replace this toast with the call that performs the action.
    PressedExport: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: the program status would export here",
          uniqueID: "export-status",
        }),
      ),
    RequestedRiskOpen: ($, { id }) => $.evolve({ openRiskId: id }),
    RequestedRiskClose: ($, { id }) =>
      $.evolve({
        openRiskId: $.model.openRiskId === id ? null : $.model.openRiskId,
      }),
  },
  view: (h, model) => {
    const milestones = byPhase(MILESTONES, model.phase);
    const workstreams = byPhase(WORKSTREAMS, model.phase);
    return Layout(h, {
      height: "fill",
      header: ProgramHeader(h, model.phase),
      content: LayoutContent(h, {
        role: "main",
        padding: 0,
        xstyle: styles.contentBottomPad,
      }).children(
        Section(
          h,
          { padding: 6, dividers: ["bottom"] },
          VStack(h, { gap: 6, xstyle: styles.contentColumn }).children(
            SectionHeading(
              h,
              "Milestone timeline",
              `Project days 0–${String(TIMELINE_DAYS)} · dashed line marks today`,
            ),
            milestones.length === 0
              ? PhaseEmptyState(h, "milestones")
              : GanttChart(h, milestones),
          ),
        ),
        Section(
          h,
          {
            padding: 6,
            paddingBlock: 10,
            dividers: ["bottom"],
          },
          Grid(h, {
            gap: 10,
            columns: { minWidth: 320, max: 3 },
            xstyle: styles.contentColumn,
          }).children(
            VStack(h, { gap: 5 }).children(
              PanelHeading(
                h,
                "Overall progress",
                `${String(TOTAL_TASKS)} tasks · ${String(TOTAL_POINTS)} story points`,
              ),
              TaskProgressDonut(h),
            ),
            VStack(h, { gap: 5 }).children(
              PanelHeading(
                h,
                "Scope burndown",
                `Remaining story points · ${String(BURNDOWN.length)} weeks`,
              ),
              BurndownChart(h),
            ),
            RisksPanel(h, byPhase(RISKS, model.phase), model.openRiskId),
          ),
        ),
        Section(
          h,
          { padding: 6, paddingBlock: 10 },
          VStack(h, { gap: 6, xstyle: styles.contentColumn }).children(
            SectionHeading(
              h,
              "Workstreams",
              `${String(workstreams.length)} of ${String(WORKSTREAMS.length)}`,
            ),
            workstreams.length === 0
              ? PhaseEmptyState(h, "workstreams")
              : Table(h, {
                  data: workstreams,
                  columns: workstreamColumns(h),
                  idKey: "id",
                  density: "balanced",
                  dividers: "rows",
                  hasHover: true,
                }),
          ),
        ),
      ),
    });
  },
});
