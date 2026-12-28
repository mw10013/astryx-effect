import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { Chart } from "astryx-effect/Chart.ts";
import {
  dateTimeFormat,
  fullNumber,
  numberFormat,
  type ValueFormat,
} from "astryx-effect/chartFormat.ts";
import { line } from "astryx-effect/chartMarks.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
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
import { List } from "astryx-effect/List.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { StatusDot, type StatusDotVariant } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowDown as ArrowDownSvg,
  ArrowUp as ArrowUpSvg,
  BellRing as BellRingSvg,
  Server as ServerSvg,
} from "lucide-static";

const ArrowDown = svg(ArrowDownSvg);
const ArrowUp = svg(ArrowUpSvg);
const BellRing = svg(BellRingSvg);
const Server = svg(ServerSvg);
// Heroicons' solid `StopIcon`: Lucide's square is an outline.
const Stop = svg(
  '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clip-rule="evenodd" /></svg>',
);

const NARROW_QUERY = "(max-width: 1024px)";

// ============= TYPES =============

const TimeWindow = Schema.Literals(["1h", "1d", "7d"]);
type TimeWindow = typeof TimeWindow.Type;

const Environment = Schema.Literals(["production", "staging", "development"]);
type Environment = typeof Environment.Type;

const Region = Schema.Literals([
  "all",
  "us-east-1",
  "us-west-2",
  "eu-west-1",
  "ap-southeast-1",
]);
type Region = typeof Region.Type;

type HealthStatus = "healthy" | "warning" | "critical";

const STATUS_STROKE: Record<HealthStatus, string> = {
  healthy: colorVars["--color-text-success"],
  warning: colorVars["--color-text-warning"],
  critical: colorVars["--color-text-error"],
};

const STATUS_DOT: Record<HealthStatus, StatusDotVariant> = {
  healthy: "success",
  warning: "warning",
  critical: "error",
};

const STATUS_LABEL: Record<HealthStatus, string> = {
  healthy: "Healthy",
  warning: "Degraded",
  critical: "Down",
};

const SEVERITY_RANK: Record<HealthStatus, number> = {
  critical: 0,
  warning: 1,
  healthy: 2,
};

// ============= DETERMINISTIC TIME-SERIES =============

const ENV_FACTOR: Record<Environment, number> = {
  production: 1,
  staging: 0.16,
  development: 0.04,
};

const ENV_LATENCY_FACTOR: Record<Environment, number> = {
  production: 1,
  staging: 0.82,
  development: 0.7,
};

// Pseudo-noise in [0, 1), the same on every render.
const hashNoise = (i: number, seed: number) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43_758.5453;
  return x - Math.floor(x);
};

// Signed jitter in [-1, 1).
const jitter = (i: number, seed: number) => {
  return hashNoise(i, seed) * 2 - 1;
};

// Sparse heavy-tail burst in [0, 1], zero most of the time.
const burstAt = (i: number, seed: number, rate: number) => {
  const gate = hashNoise(i, seed);
  if (gate < 1 - rate) {
    return 0;
  }
  const t = (gate - (1 - rate)) / rate;
  return t * t;
};

// A Monday, so the week window runs from Mon to Sun.
const SERIES_START = DateTime.makeUnsafe("2026-06-22T00:00:00Z");

// A diurnal baseline under constant jitter, punctuated by sparse bursts, with a
// sustained latency spike mid-window to match the SEV2 alert in the rail.
const buildWindow = (n: number, stepSec: number, cycles: number) => {
  const spikeCenter = Math.round(n * 0.62);
  const spikeWidth = Math.max(3, Math.round(n * 0.05));

  return Array.from({ length: n }, (_, i) => {
    const phase = (i / n) * Math.PI * 2 * cycles;
    const diurnal = Math.sin(phase);
    const diurnal2 = Math.sin(phase + 1.1);
    const diurnal3 = Math.sin(phase + 2.3);

    const dist = Math.abs(i - spikeCenter);
    const spike = dist <= spikeWidth ? (1 - dist / (spikeWidth + 1)) * 170 : 0;

    // A real slowdown hits the whole distribution, hardest at the tail.
    const burst = burstAt(i, 3.1, 0.14);
    // Deploys and outages move every region together.
    const pulse = burstAt(i, 7.3, 0.18) - burstAt(i, 9.7, 0.12);

    return {
      time: DateTime.formatIso(
        DateTime.add(SERIES_START, { seconds: i * stepSec }),
      ),
      p50: 46 + 9 * diurnal + spike * 0.15 + burst * 11 + jitter(i, 1) * 4,
      p95: 158 + 38 * diurnal + spike * 0.6 + burst * 58 + jitter(i, 2) * 15,
      p99: 312 + 88 * diurnal + spike * 1.6 + burst * 195 + jitter(i, 3) * 38,
      useast: 9200 + 2600 * diurnal + pulse * 1500 + jitter(i, 11) * 520,
      uswest: 6100 + 1500 * diurnal2 + pulse * 900 + jitter(i, 13) * 380,
      euwest: 3900 + 1200 * diurnal3 + pulse * 620 + jitter(i, 17) * 260,
    };
  });
};

type SeriesPoint = ReturnType<typeof buildWindow>[number];
type MetricKey = Exclude<keyof SeriesPoint, "time">;

const CLOCK = dateTimeFormat({
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

interface WindowSeries {
  readonly points: readonly SeriesPoint[];
  readonly formatTime: ValueFormat;
  readonly maxTicks: number;
}

const SERIES: Record<TimeWindow, WindowSeries> = {
  "1h": { points: buildWindow(120, 30, 1.2), formatTime: CLOCK, maxTicks: 6 },
  "1d": { points: buildWindow(144, 600, 2), formatTime: CLOCK, maxTicks: 6 },
  "7d": {
    points: buildWindow(168, 3600, 7),
    formatTime: dateTimeFormat({ weekday: "short", timeZone: "UTC" }),
    maxTicks: 7,
  },
};

// ============= KPI DATA (per environment) =============

interface Kpi {
  readonly key: "health" | "error" | "latency" | "availability";
  readonly label: string;
  readonly value: string;
  readonly status: HealthStatus;
  readonly statusLabel: string;
  readonly delta: string;
  /** Whether the delta direction is good. */
  readonly deltaPositive: boolean;
}

const KPI_BY_ENV: Record<Environment, readonly Kpi[]> = {
  production: [
    {
      key: "health",
      label: "Overall health",
      value: "98.6%",
      status: "healthy",
      statusLabel: "Healthy",
      delta: "+0.3%",
      deltaPositive: true,
    },
    {
      key: "error",
      label: "Error rate",
      value: "1.84%",
      status: "warning",
      statusLabel: "Elevated",
      delta: "+0.9%",
      deltaPositive: false,
    },
    {
      key: "latency",
      label: "p99 latency",
      value: "512 ms",
      status: "warning",
      statusLabel: "Above target",
      delta: "+84 ms",
      deltaPositive: false,
    },
    {
      key: "availability",
      label: "Availability",
      value: "99.98%",
      status: "healthy",
      statusLabel: "Operational",
      delta: "+0.01%",
      deltaPositive: true,
    },
  ],
  staging: [
    {
      key: "health",
      label: "Overall health",
      value: "99.4%",
      status: "healthy",
      statusLabel: "Healthy",
      delta: "+0.1%",
      deltaPositive: true,
    },
    {
      key: "error",
      label: "Error rate",
      value: "0.42%",
      status: "healthy",
      statusLabel: "Nominal",
      delta: "-0.2%",
      deltaPositive: true,
    },
    {
      key: "latency",
      label: "p99 latency",
      value: "338 ms",
      status: "healthy",
      statusLabel: "Within target",
      delta: "-12 ms",
      deltaPositive: true,
    },
    {
      key: "availability",
      label: "Availability",
      value: "99.95%",
      status: "healthy",
      statusLabel: "Operational",
      delta: "0.00%",
      deltaPositive: true,
    },
  ],
  development: [
    {
      key: "health",
      label: "Overall health",
      value: "96.1%",
      status: "warning",
      statusLabel: "Flaky",
      delta: "-1.8%",
      deltaPositive: false,
    },
    {
      key: "error",
      label: "Error rate",
      value: "3.10%",
      status: "critical",
      statusLabel: "High",
      delta: "+1.4%",
      deltaPositive: false,
    },
    {
      key: "latency",
      label: "p99 latency",
      value: "274 ms",
      status: "healthy",
      statusLabel: "Within target",
      delta: "-30 ms",
      deltaPositive: true,
    },
    {
      key: "availability",
      label: "Availability",
      value: "99.20%",
      status: "warning",
      statusLabel: "Degraded",
      delta: "-0.6%",
      deltaPositive: false,
    },
  ],
};

// 120 samples per KPI, tail-sliced to the active window so it ends "now".
const SPARKLINES: Record<Kpi["key"], readonly number[]> = {
  // prettier-ignore
  health: [97.6, 97.6, 97.7, 97.6, 98, 97.4, 96.5, 97.3, 97.3, 97, 97, 97.6, 96.8, 97.2, 91.7, 92.2, 95, 96.3, 96.5, 96.4, 96.8, 95.9, 96.7, 96.7, 96.4, 97.1, 97, 97, 96.1, 96.7, 96, 95.7, 96.9, 97.3, 96.1, 95.8, 96.9, 96.2, 96.6, 96.7, 97.2, 92.7, 96.5, 97.2, 96.5, 95.8, 96, 97.4, 96.8, 96.9, 96.4, 96.9, 97.3, 96.2, 97.3, 96.2, 97, 97.3, 89.5, 90.1, 91.8, 95.1, 96.4, 97.7, 97.2, 97.8, 97, 97.5, 97.1, 98, 96.8, 96.8, 97.7, 97.7, 96.8, 97.2, 93.2, 95.3, 97.2, 97.7, 97.3, 98.2, 97.6, 97.3, 97, 97.4, 96.5, 98, 96.9, 97.1, 96.5, 96.4, 97.6, 87.4, 90, 94.1, 97.1, 97.1, 97.5, 97.6, 96.9, 96.9, 96.8, 96.5, 95.8, 96.7, 96.7, 97.2, 91.7, 91.5, 92.3, 95.3, 96.9, 97.4, 96.8, 97.9, 97.5, 98.3, 97.9, 98.6],
  // prettier-ignore
  error: [0.62, 0.64, 0.98, 0.82, 0.86, 0.83, 1.02, 1.29, 1.24, 2.41, 1.57, 0.96, 0.91, 1.43, 1.36, 1.16, 1.33, 0.95, 1.18, 1.3, 1.48, 1.05, 1.41, 1.06, 1.03, 1.36, 1, 3.71, 2.85, 1.7, 1.41, 1.29, 1.35, 1.35, 1.19, 1.27, 1.2, 0.91, 0.95, 1.06, 1.26, 1.28, 1.19, 1.09, 2.21, 1.52, 0.83, 0.94, 1.17, 0.81, 1.11, 1.24, 1.18, 0.76, 1.09, 1.08, 1.22, 1.02, 1, 5.18, 4.39, 3.74, 2.23, 1, 1.3, 1.53, 1.42, 1.16, 1.18, 1.52, 1.45, 1.34, 3.13, 2.1, 1.66, 1.74, 1.69, 1.33, 1.43, 1.73, 1.73, 1.51, 1.63, 1.55, 1.56, 1.74, 2, 1.46, 5.44, 4.33, 2.3, 1.99, 1.77, 1.82, 1.98, 1.86, 1.88, 1.51, 1.42, 1.82, 1.71, 3.88, 2.22, 1.72, 1.65, 1.64, 1.42, 1.69, 1.39, 1.81, 1.66, 1.3, 1.32, 1.75, 6.22, 5.03, 2.35, 1.39, 1.25, 1.84],
  // prettier-ignore
  latency: [322, 371, 287, 357, 313, 353, 320, 617, 421, 363, 377, 399, 350, 401, 421, 420, 430, 365, 401, 797, 635, 477, 365, 412, 380, 421, 380, 411, 393, 401, 436, 378, 376, 569, 389, 419, 417, 342, 347, 376, 385, 347, 393, 328, 328, 367, 304, 871, 812, 707, 411, 317, 316, 367, 331, 320, 354, 349, 326, 309, 323, 631, 396, 306, 295, 293, 355, 334, 324, 372, 1012, 850, 489, 355, 324, 346, 353, 406, 365, 362, 377, 348, 437, 423, 664, 437, 397, 413, 402, 427, 404, 438, 491, 479, 447, 500, 440, 903, 776, 555, 476, 506, 439, 461, 502, 496, 485, 474, 470, 503, 1198, 1080, 930, 609, 456, 507, 426, 451, 427, 512],
  // prettier-ignore
  availability: [99.891, 99.956, 99.885, 99.964, 99.882, 99.92, 99.696, 99.897, 99.913, 99.948, 99.918, 99.942, 99.921, 99.928, 99.94, 99.902, 99.551, 99.853, 99.853, 99.891, 99.887, 99.926, 99.912, 99.911, 99.739, 99.873, 99.877, 99.85, 99.844, 99.895, 99.854, 99.851, 99.912, 99.426, 99.593, 99.821, 99.851, 99.928, 99.767, 99.852, 99.854, 99.866, 99.87, 99.929, 99.856, 99.925, 99.672, 99.882, 99.926, 99.865, 99.944, 99.941, 99.807, 99.91, 99.892, 99.922, 99.937, 99.338, 99.491, 99.743, 99.925, 99.871, 99.95, 99.909, 99.949, 99.687, 99.844, 99.911, 99.93, 99.882, 99.894, 99.536, 99.833, 99.867, 99.927, 99.88, 99.883, 99.926, 99.895, 99.653, 99.827, 99.906, 99.941, 99.893, 99.863, 99.916, 99.781, 99.885, 99.846, 99.896, 99.876, 99.485, 99.534, 99.738, 99.832, 99.241, 99.321, 99.422, 99.698, 99.828, 99.824, 99.837, 99.828, 99.61, 99.761, 99.878, 99.843, 99.845, 99.529, 99.75, 99.838, 99.83, 99.423, 99.728, 99.817, 99.827, 99.811, 99.871, 99.925, 99.98],
};

// ============= DRILL-DOWN ROWS =============

interface HostRow {
  readonly id: string;
  readonly service: string;
  readonly environment: Environment;
  readonly region: Exclude<Region, "all">;
  readonly instances: number;
  readonly rpm: number;
  readonly errorRate: number;
  readonly p99: number;
  readonly status: HealthStatus;
}

const HOST_ROWS: readonly HostRow[] = [
  {
    id: "1",
    service: "checkout-api",
    environment: "production",
    region: "us-east-1",
    instances: 24,
    rpm: 9240,
    errorRate: 2.1,
    p99: 512,
    status: "warning",
  },
  {
    id: "2",
    service: "checkout-api",
    environment: "production",
    region: "us-west-2",
    instances: 18,
    rpm: 6110,
    errorRate: 0.3,
    p99: 214,
    status: "healthy",
  },
  {
    id: "3",
    service: "checkout-api",
    environment: "production",
    region: "eu-west-1",
    instances: 12,
    rpm: 3980,
    errorRate: 0.4,
    p99: 236,
    status: "healthy",
  },
  {
    id: "4",
    service: "search-indexer",
    environment: "production",
    region: "us-east-1",
    instances: 16,
    rpm: 4120,
    errorRate: 5.8,
    p99: 1180,
    status: "critical",
  },
  {
    id: "5",
    service: "search-indexer",
    environment: "production",
    region: "ap-southeast-1",
    instances: 8,
    rpm: 2040,
    errorRate: 0.9,
    p99: 342,
    status: "healthy",
  },
  {
    id: "6",
    service: "payments",
    environment: "production",
    region: "us-east-1",
    instances: 20,
    rpm: 5310,
    errorRate: 0.2,
    p99: 188,
    status: "healthy",
  },
  {
    id: "7",
    service: "payments",
    environment: "production",
    region: "eu-west-1",
    instances: 10,
    rpm: 2760,
    errorRate: 0.2,
    p99: 205,
    status: "healthy",
  },
  {
    id: "8",
    service: "edge-cdn",
    environment: "production",
    region: "eu-west-1",
    instances: 30,
    rpm: 14_820,
    errorRate: 1.6,
    p99: 402,
    status: "warning",
  },
  {
    id: "9",
    service: "auth",
    environment: "production",
    region: "us-west-2",
    instances: 14,
    rpm: 4530,
    errorRate: 0.1,
    p99: 96,
    status: "healthy",
  },
  {
    id: "10",
    service: "notifications",
    environment: "production",
    region: "ap-southeast-1",
    instances: 6,
    rpm: 1210,
    errorRate: 0.5,
    p99: 268,
    status: "healthy",
  },
  {
    id: "11",
    service: "checkout-api",
    environment: "staging",
    region: "us-east-1",
    instances: 3,
    rpm: 420,
    errorRate: 0.4,
    p99: 198,
    status: "healthy",
  },
  {
    id: "12",
    service: "search-indexer",
    environment: "staging",
    region: "us-east-1",
    instances: 2,
    rpm: 180,
    errorRate: 1.1,
    p99: 356,
    status: "warning",
  },
  {
    id: "13",
    service: "checkout-api",
    environment: "development",
    region: "us-west-2",
    instances: 1,
    rpm: 44,
    errorRate: 3.2,
    p99: 274,
    status: "warning",
  },
  {
    id: "14",
    service: "auth",
    environment: "development",
    region: "us-west-2",
    instances: 1,
    rpm: 38,
    errorRate: 6.4,
    p99: 512,
    status: "critical",
  },
];

// ============= ALERTS =============

type AlertState = "firing" | "acknowledged" | "resolved";

interface Alert {
  readonly id: string;
  readonly severity: HealthStatus;
  readonly title: string;
  readonly service: string;
  readonly at: string;
  readonly state: AlertState;
}

const ALERT_STATE_TOKEN: Record<
  AlertState,
  { label: string; color: "red" | "yellow" | "green" }
> = {
  firing: { label: "Firing", color: "red" },
  acknowledged: { label: "Ack", color: "yellow" },
  resolved: { label: "Resolved", color: "green" },
};

const ALERTS: readonly Alert[] = [
  {
    id: "AL-8842",
    severity: "critical",
    title: "search-indexer 5xx rate above 5%",
    service: "search-indexer · us-east-1",
    at: "2026-06-30T21:14:00Z",
    state: "firing",
  },
  {
    id: "AL-8841",
    severity: "warning",
    title: "checkout-api p99 latency above 500ms",
    service: "checkout-api · us-east-1",
    at: "2026-06-30T21:02:00Z",
    state: "firing",
  },
  {
    id: "AL-8840",
    severity: "warning",
    title: "edge-cdn cache hit ratio degraded",
    service: "edge-cdn · eu-west-1",
    at: "2026-06-30T20:41:00Z",
    state: "acknowledged",
  },
  {
    id: "AL-8839",
    severity: "critical",
    title: "auth error rate spike in dev cluster",
    service: "auth · us-west-2",
    at: "2026-06-30T20:18:00Z",
    state: "acknowledged",
  },
  {
    id: "AL-8838",
    severity: "warning",
    title: "notifications queue depth climbing",
    service: "notifications · ap-southeast-1",
    at: "2026-06-30T19:55:00Z",
    state: "firing",
  },
  {
    id: "AL-8837",
    severity: "warning",
    title: "payments settlement job heartbeat missed",
    service: "payments · us-east-1",
    at: "2026-06-30T18:30:00Z",
    state: "resolved",
  },
];

const ALERT_ORDER: readonly AlertState[] = [
  "firing",
  "acknowledged",
  "resolved",
];

// ============= CONTROLS =============

const TimeWindowControl = makeSegmentedControl({ value: TimeWindow });

const TIME_WINDOWS = TimeWindow.literals.map((value) => ({
  value,
  label: value,
}));

const ENVIRONMENT_LABEL: Record<Environment, string> = {
  production: "Production",
  staging: "Staging",
  development: "Development",
};

const ENVIRONMENTS = Environment.literals.map((value) => ({
  value,
  label: ENVIRONMENT_LABEL[value],
}));

const regionLabel = (region: Region) =>
  region === "all" ? "All regions" : region;

const REGIONS = Region.literals.map((value) => ({
  value,
  label: regionLabel(value),
}));

const DashboardAlertRailMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  PickedTimeWindow: { value: TimeWindow },
  PickedEnvironment: { value: Environment },
  PickedRegion: { value: Region },
});

// ============= STYLES =============

const styles = stylex.create({
  page: { height: "100dvh" },
  // Translucent, so the band reads the same on a card and on the panel.
  railHeader: { backgroundColor: colorVars["--color-background-muted"] },
  // The opaque layer the translucent band needs; without it the rows read
  // through the header as they scroll past.
  stickyHeader: {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    backgroundColor: colorVars["--color-background-surface"],
  },
  // Below ~420px the row can't honor the 3px bar floor, so it scrolls rather
  // than thinning bars, which would hide the outage days this strip shows.
  strip: {
    display: "flex",
    gap: spacingVars["--spacing-0-5"],
    overflowX: "auto",
    overscrollBehaviorX: "contain",
    scrollbarWidth: "thin",
  },
  // No radius: at 3–8px wide the smallest token (4px) rounds a bar away.
  bar: {
    flexBasis: 0,
    flexGrow: 1,
    minWidth: "3px",
    height: "30px",
    backgroundColor: "currentColor",
  },
});

const uptimeColors = stylex.create({
  operational: { color: colorVars["--color-success"] },
  degraded: { color: colorVars["--color-warning"] },
  down: { color: colorVars["--color-error"] },
});

const classOf = (...styled: readonly stylex.StyleXStyles[]) =>
  stylex.props(...styled).className ?? "";

// ============= CHART CARDS =============

interface ChartLine {
  readonly key: MetricKey;
  readonly label: string;
  readonly color: string;
}

const BLUE = dataVars["--color-data-categorical-blue"];
const ORANGE = dataVars["--color-data-categorical-orange"];
const PURPLE = dataVars["--color-data-categorical-purple"];
const TEAL = dataVars["--color-data-categorical-teal"];

const LATENCY_LINES: readonly ChartLine[] = [
  { key: "p50", label: "p50", color: BLUE },
  { key: "p95", label: "p95", color: ORANGE },
  { key: "p99", label: "p99", color: PURPLE },
];

const TRAFFIC_LINES: readonly ChartLine[] = [
  { key: "useast", label: "us-east-1", color: BLUE },
  { key: "uswest", label: "us-west-2", color: TEAL },
  { key: "euwest", label: "eu-west-1", color: ORANGE },
];

const MetricChart = <M>(
  h: Html.H<M>,
  props: {
    readonly title: string;
    readonly subtitle: string;
    readonly series: WindowSeries;
    readonly lines: readonly ChartLine[];
    readonly scale: number;
    readonly formatValue: ValueFormat;
    readonly isNarrow: boolean;
  },
) => {
  const { series, lines, formatValue } = props;
  const data = series.points.map((point) => ({
    time: point.time,
    ...Object.fromEntries(
      lines.map(({ key }) => [key, Math.round(point[key] * props.scale)]),
    ),
  }));
  const top = Math.max(
    ...series.points.flatMap((point) => lines.map(({ key }) => point[key])),
  );
  return Card(h, { padding: 6 }).children(
    VStack(h, { gap: 4 }).children(
      VStack(h, { gap: 1 }).children(
        Heading(h, { level: 3 }).children(props.title),
        Text(h, { type: "supporting", color: "secondary" }).children(
          props.subtitle,
        ),
      ),
      Chart(h, {
        key: props.title,
        props: {
          data,
          xKey: "time",
          series: lines.map(({ key, label, color }) =>
            line(key, { label, color, strokeWidth: 1.5, formatValue }),
          ),
          height: 280,
          // From 0, with headroom for the highest line's stroke.
          yDomain: [0, top * props.scale * 1.05],
          grid: {},
          axes: [
            {
              position: "bottom",
              formatTick: series.formatTime,
              maxTicks: props.isNarrow ? 4 : series.maxTicks,
            },
            { position: "left", formatTick: formatValue },
          ],
          formatXValue: series.formatTime,
          tooltip: true,
          legend: true,
        },
      }),
    ),
  );
};

// ============= KPI TILE =============

// Every window stays densely sampled: a thinned sparkline smooths its spikes.
const SPARK_LEN: Record<TimeWindow, number> = { "1h": 60, "1d": 90, "7d": 120 };

const KpiTile = <M>(h: Html.H<M>, kpi: Kpi, timeWindow: TimeWindow) => {
  const spark = SPARKLINES[kpi.key].slice(-SPARK_LEN[timeWindow]);
  return Card(h, { padding: 4 }).children(
    VStack(h, { gap: 2 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        StatusDot(h, {
          variant: STATUS_DOT[kpi.status],
          label: kpi.statusLabel,
          isPulsing: kpi.status === "critical",
        }).attr("title", kpi.statusLabel),
        Text(h, { type: "label", color: "secondary" }).children(kpi.label),
      ),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Heading(h, { level: 2 }).children(kpi.value),
        HStack(h, { gap: 1, vAlign: "center" }).children(
          Icon(h, {
            icon: kpi.deltaPositive ? ArrowUp : ArrowDown,
            size: "xsm",
            color: kpi.deltaPositive ? "success" : "error",
          }),
          Text(h, { type: "supporting", color: "secondary" }).children(
            kpi.delta,
          ),
        ),
      ),
      Chart(h, {
        key: `sparkline-${kpi.key}`,
        props: {
          data: spark.map((value, sample) => ({ sample, value })),
          xKey: "sample",
          series: [
            line("value", {
              label: kpi.label,
              color: STATUS_STROKE[kpi.status],
              strokeWidth: 1.25,
            }),
          ],
          height: 40,
          margin: { top: 4, right: 0, bottom: 2, left: 0 },
          xDomain: [0, spark.length - 1],
          // Fitted to the data: from 0, availability (99.2–100%) draws flat.
          yDomain: [Math.min(...spark), Math.max(...spark)],
        },
      }),
    ),
  );
};

// ============= RAIL SECTIONS =============

/**
 * One labelled region of the triage rail. `isInRail` pins the header to the
 * top of the panel, whose one scroll region both sections share. Folded
 * inline, each section gets its own card.
 */
const RailSection = <M>(
  h: Html.H<M>,
  props: {
    readonly icon: View.Input<M>;
    readonly title: string;
    readonly subtitle: string;
    readonly badge: View.Input<M>;
    readonly isInRail: boolean;
  },
  children: View.Input<M>,
) =>
  VStack(h, { gap: 0 }).children(
    VStack(h, {
      gap: 0,
      xstyle: props.isInRail ? styles.stickyHeader : undefined,
    }).children(
      VStack(h, { gap: 1, padding: 4, xstyle: styles.railHeader }).children(
        HStack(h, { gap: 2, vAlign: "center" }).children(
          props.icon,
          h.div
            .class(classOf(...stackItem({ size: "fill" })))
            .children(Heading(h, { level: 3 }).children(props.title)),
          props.badge,
        ),
        Text(h, { type: "supporting", color: "secondary" }).children(
          props.subtitle,
        ),
      ),
      Divider(h),
    ),
    children,
  );

const AlertsFeed = <M>(h: Html.H<M>, isInRail: boolean) => {
  const firing = ALERTS.filter(({ state }) => state === "firing").length;
  return RailSection(
    h,
    {
      icon: Icon(h, { icon: BellRing, size: "sm", color: "error" }),
      title: "Active alerts",
      subtitle: `${String(ALERTS.length)} in the last 24h · newest first`,
      badge: Badge(h, { label: `${String(firing)} firing`, variant: "error" }),
      isInRail,
    },
    ALERT_ORDER.map((state) =>
      List(
        h,
        { key: state, density: "compact", hasDividers: true },
        ALERTS.filter((alert) => alert.state === state).map((alert) => ({
          label: alert.title,
          description: alert.service,
          startContent: StatusDot(h, {
            variant: STATUS_DOT[alert.severity],
            label: alert.severity,
            isPulsing: state === "firing" && alert.severity === "critical",
          }),
          endContent: VStack(h, { gap: 1, hAlign: "end" }).children(
            Token(h, { size: "sm", ...ALERT_STATE_TOKEN[state] }),
            Timestamp(h, {
              key: alert.id,
              value: alert.at,
              format: "relative",
              color: "secondary",
            }),
          ),
        })),
      ),
    ),
  );
};

const errorColor = (rate: number) =>
  rate >= 5 ? "red" : rate >= 1.5 ? "yellow" : "green";

const formatRpm = (rpm: number) =>
  rpm >= 1000 ? `${(rpm / 1000).toFixed(1)}k rpm` : `${String(rpm)} rpm`;

const NoServices = <M>(h: Html.H<M>) =>
  EmptyState(h, {
    title: "No services in this view",
    description:
      "Nothing reports in the selected environment and region. Try widening the region filter.",
    icon: Icon(h, { icon: Server, size: "lg" }),
    isCompact: true,
  });

/** Rows sort worst-first, since a scrolling rail can't be scanned like a grid. */
const ServiceBreakdown = <M>(
  h: Html.H<M>,
  rows: readonly HostRow[],
  contextLabel: string,
  isInRail: boolean,
) =>
  RailSection(
    h,
    {
      icon: Icon(h, { icon: Server, size: "sm", color: "secondary" }),
      title: "Service breakdown",
      subtitle: contextLabel,
      badge: Badge(h, { label: rows.length, variant: "neutral" }),
      isInRail,
    },
    rows.length === 0
      ? NoServices(h)
      : List(
          h,
          { density: "compact", hasDividers: true },
          rows
            .toSorted(
              (a, b) =>
                SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status] ||
                b.errorRate - a.errorRate,
            )
            .map((row) => ({
              label: row.service,
              description: `${row.region} · ${String(row.instances)} hosts · ${formatRpm(row.rpm)}`,
              startContent: StatusDot(h, {
                variant: STATUS_DOT[row.status],
                label: STATUS_LABEL[row.status],
                isPulsing: row.status === "critical",
              }),
              endContent: VStack(h, { gap: 1, hAlign: "end" }).children(
                HStack(h, { gap: 1, vAlign: "center" }).children(
                  Text(h, { type: "supporting", color: "secondary" }).children(
                    "p99",
                  ),
                  Text(h, { type: "body", weight: "semibold" }).children(
                    `${String(row.p99)} ms`,
                  ),
                ),
                Token(h, {
                  size: "sm",
                  color: errorColor(row.errorRate),
                  label: `${row.errorRate.toFixed(1)}% err`,
                }),
              ),
            })),
        ),
  );

// ============= UPTIME HISTORY =============

// Deliberately on its own time base, not the header's 1h/1d/7d control: uptime
// is measured in days. Environment and region still filter the roster.
const UPTIME_DAYS = 90;
const DAY_INDEXES = Array.from({ length: UPTIME_DAYS }, (_, i) => i);

type UptimeStatus = "operational" | "degraded" | "down";

const UPTIME_LABEL: Record<UptimeStatus, string> = {
  operational: "Operational",
  degraded: "Partial degradation",
  down: "Downtime",
};

const UPTIME_ORDER: readonly UptimeStatus[] = [
  "operational",
  "degraded",
  "down",
];

const DAY_UPTIME: Record<UptimeStatus, number> = {
  operational: 100,
  degraded: 98.4,
  down: 82,
};

const UPTIME_ENV_RISK: Record<Environment, number> = {
  production: 1,
  staging: 1.6,
  development: 3,
};

const UPTIME_STATUS_RISK: Record<HealthStatus, number> = {
  healthy: 1,
  warning: 3.5,
  critical: 7,
};

// The strip's last bar has to agree with what the rest of the page reports.
const UPTIME_TODAY: Record<HealthStatus, UptimeStatus> = {
  healthy: "operational",
  warning: "degraded",
  critical: "down",
};

// Stable per service, so a history doesn't reshuffle as the roster is filtered.
const seedForService = (service: string) =>
  Array.from(
    { length: service.length },
    (_, i) => service.codePointAt(i) ?? 0,
  ).reduce((seed, code) => (seed * 31 + code) % 9973, 7);

const buildUptime = (
  service: string,
  environment: Environment,
  status: HealthStatus,
) => {
  const seed = seedForService(service);
  const risk = UPTIME_ENV_RISK[environment] * UPTIME_STATUS_RISK[status];

  // Fixed quotas rather than a per-day coin flip: over 90 draws the variance of
  // independent rolls swamps the risk signal. The ±40% wobble keeps same-status
  // peers from rendering identically without reordering the bands.
  const downWobble = 0.6 + 0.8 * hashNoise(seed, 3.7);
  const degradedWobble = 0.6 + 0.8 * hashNoise(seed, 5.9);
  const downCount = Math.round(
    UPTIME_DAYS * Math.min(0.09, 0.005 * risk) * downWobble,
  );
  const degradedCount = Math.round(
    UPTIME_DAYS * Math.min(0.32, 0.02 * risk) * degradedWobble,
  );

  const ranked = DAY_INDEXES.toSorted(
    (a, b) => hashNoise(b, seed) - hashNoise(a, seed),
  );
  const days = DAY_INDEXES.map((day): UptimeStatus => {
    if (day === UPTIME_DAYS - 1) return UPTIME_TODAY[status];
    const rank = ranked.indexOf(day);
    if (rank < downCount) return "down";
    return rank < downCount + degradedCount ? "degraded" : "operational";
  });

  // Per-service, not per-day: a per-day wobble averages out to the same figure
  // for every service, leaving equal-quota peers showing an identical number.
  const cleanDay = DAY_UPTIME.operational - 0.02 - hashNoise(seed, 11.3) * 0.06;
  const served = days.reduce(
    (sum, day, i) =>
      sum +
      (day === "operational"
        ? cleanDay - hashNoise(i, seed + 1) * 0.02
        : DAY_UPTIME[day]),
    0,
  );

  return {
    service,
    status,
    days,
    uptime: served / UPTIME_DAYS,
    degradedDays: days.filter((day) => day === "degraded").length,
    downDays: days.filter((day) => day === "down").length,
  };
};

type ServiceUptime = ReturnType<typeof buildUptime>;

// Index 0 is the oldest day, UPTIME_DAYS - 1 is today.
const dayLabel = (i: number) => {
  const ago = UPTIME_DAYS - 1 - i;
  if (ago === 0) return "Today";
  return ago === 1 ? "Yesterday" : `${String(ago)} days ago`;
};

/** One service's 90-day strip: a single image to assistive tech. */
const UptimeStrip = <M>(h: Html.H<M>, entry: ServiceUptime) => {
  const { service, days, degradedDays, downDays } = entry;
  const incidents =
    downDays === 0 && degradedDays === 0
      ? "no incidents"
      : `${String(degradedDays)} degraded ${degradedDays === 1 ? "day" : "days"}, ${String(downDays)} with downtime`;
  return h.div
    .class(classOf(styles.strip))
    .attrs({
      role: "img",
      "aria-label": `${String(UPTIME_DAYS)}-day uptime for ${service}: ${incidents}.`,
    })
    .children(
      days.map((day, i) =>
        h.div
          .class(classOf(styles.bar, uptimeColors[day]))
          .attr("title", `${dayLabel(i)} — ${UPTIME_LABEL[day]}`),
      ),
    );
};

const UptimeRow = <M>(h: Html.H<M>, entry: ServiceUptime) =>
  VStack(h, { gap: 2 }).children(
    HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        StatusDot(h, {
          variant: STATUS_DOT[entry.status],
          label: STATUS_LABEL[entry.status],
          isPulsing: entry.status === "critical",
        }),
        Heading(h, { level: 4, accessibilityLevel: 3 }).children(entry.service),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `${entry.uptime.toFixed(2)}% uptime`,
      ),
    ),
    UptimeStrip(h, entry),
  );

/** One strip per service, taking the worst status across its regions. */
const AllServicesUptime = <M>(
  h: Html.H<M>,
  rows: readonly HostRow[],
  environment: Environment,
  contextLabel: string,
) => {
  const worst = new Map<string, HealthStatus>();
  for (const { service, status } of rows) {
    const known = worst.get(service);
    if (known === undefined || SEVERITY_RANK[status] < SEVERITY_RANK[known]) {
      worst.set(service, status);
    }
  }
  const entries = [...worst]
    .toSorted(([a], [b]) => a.localeCompare(b, "en"))
    .map(([service, status]) => buildUptime(service, environment, status));

  return VStack(h, { gap: 6 }).children(
    HStack(h, {
      gap: 3,
      vAlign: "center",
      hAlign: "between",
      wrap: "wrap",
    }).children(
      VStack(h).children(
        Heading(h, { level: 2 }).children("All services"),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `Daily uptime over the last ${String(UPTIME_DAYS)} days · ${contextLabel}`,
        ),
      ),
      HStack(h, { gap: 4, vAlign: "center", wrap: "wrap" }).children(
        UPTIME_ORDER.map((status) =>
          HStack(h, { gap: 2, vAlign: "center" }).children(
            Icon(h, { icon: Stop, size: "xsm", xstyle: uptimeColors[status] }),
            Text(h, { type: "supporting", color: "secondary" }).children(
              UPTIME_LABEL[status],
            ),
          ),
        ),
      ),
    ),
    Card(h, { padding: 6 }).children(
      entries.length === 0
        ? NoServices(h)
        : VStack(h, { gap: 6 }).children(
            entries.flatMap((entry, index) => [
              index > 0 && Divider(h),
              UptimeRow(h, entry),
            ]),
          ),
    ),
  );
};

// ============= MAIN =============

export const DashboardAlertRail = Html.component({
  name: "DashboardAlertRail",
  model: Schema.Struct({
    // Narrow first: the server render reads well at every width, and the
    // browser then reports its own.
    isNarrow: Schema.Boolean,
    timeWindow: TimeWindow,
    environment: Environment,
    region: Region,
  }),
  message: DashboardAlertRailMessage,
}).make({
  init: () => ({
    isNarrow: true,
    timeWindow: "1d" as const,
    environment: "production" as const,
    region: "all" as const,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    PickedTimeWindow: ($, { value }) => $.evolve({ timeWindow: value }),
    PickedEnvironment: ($, { value }) => $.evolve({ environment: value }),
    PickedRegion: ($, { value }) => $.evolve({ region: value }),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      DashboardAlertRailMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { isNarrow, timeWindow, environment, region } = model;
    const rows = HOST_ROWS.filter(
      (row) =>
        row.environment === environment &&
        (region === "all" || row.region === region),
    );
    const contextLabel = `${ENVIRONMENT_LABEL[environment]} · ${regionLabel(region)}`;

    const header = LayoutHeader(
      h,
      { padding: 6, hasDivider: true },
      HStack(h, {
        gap: 3,
        vAlign: "center",
        hAlign: "between",
        wrap: "wrap",
      }).children(
        VStack(h, { gap: 0, vAlign: "center" }).children(
          Heading(h, { level: 1 }).children("Service Health Monitor"),
          HStack(h, { gap: 2, vAlign: "center" }).children(
            StatusDot(h, {
              variant: "success",
              label: "Live",
              isPulsing: true,
            }).attr("title", "Auto-refreshing every 30s"),
            Text(h, { type: "supporting", color: "secondary" }).children(
              "Updated ",
              Timestamp(h, {
                key: "updated",
                value: "2026-06-30T21:15:00Z",
                format: "relative",
                type: "inherit",
                color: "inherit",
              }),
            ),
          ),
        ),
        HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
          TimeWindowControl(
            h,
            {
              label: "Time window",
              size: "lg",
              props: { value: timeWindow },
              onEmit: {
                Picked: ({ value }) =>
                  DashboardAlertRailMessage.PickedTimeWindow({ value }),
              },
            },
            TIME_WINDOWS,
          ),
          Selector(h, {
            key: "environment",
            label: "Environment",
            isLabelHidden: true,
            size: "lg",
            props: { items: ENVIRONMENTS, value: environment },
            onEmit: {
              Picked: ({ value }) =>
                Schema.is(Environment)(value)
                  ? DashboardAlertRailMessage.PickedEnvironment({ value })
                  : undefined,
            },
          }),
          Selector(h, {
            key: "region",
            label: "Region",
            isLabelHidden: true,
            size: "lg",
            props: { items: REGIONS, value: region },
            onEmit: {
              Picked: ({ value }) =>
                Schema.is(Region)(value)
                  ? DashboardAlertRailMessage.PickedRegion({ value })
                  : undefined,
            },
          }),
        ),
      ),
    );

    const content = LayoutContent(h, { role: "main", padding: 6 }).children(
      VStack(h, { gap: 10 }).children(
        VStack(h, { gap: 6 }).children(
          Grid(h, {
            columns: { minWidth: 240, max: 4, repeat: "fit" },
            gap: 3,
          }).children(
            KPI_BY_ENV[environment].map((kpi) => KpiTile(h, kpi, timeWindow)),
          ),
          Grid(h, {
            columns: { minWidth: 320, max: 2, repeat: "fit" },
            gap: 3,
          }).children(
            MetricChart(h, {
              title: "Response latency",
              subtitle: "Percentile latency across all services (ms)",
              series: SERIES[timeWindow],
              lines: LATENCY_LINES,
              scale: ENV_LATENCY_FACTOR[environment],
              formatValue: numberFormat({ style: "unit", unit: "millisecond" }),
              isNarrow,
            }),
            MetricChart(h, {
              title: "Request volume by region",
              subtitle: "Requests per minute (rpm)",
              series: SERIES[timeWindow],
              lines: TRAFFIC_LINES,
              scale: ENV_FACTOR[environment],
              formatValue: fullNumber(),
              isNarrow,
            }),
          ),
        ),
        Divider(h),
        AllServicesUptime(h, rows, environment, contextLabel),
        // Narrow: the rail folds in here, one card per section.
        isNarrow &&
          VStack(h, { gap: 4 }).children(
            Card(h, { padding: 0 }).children(AlertsFeed(h, false)),
            Card(h, { padding: 0 }).children(
              ServiceBreakdown(h, rows, contextLabel, false),
            ),
          ),
      ),
    );

    return Layout(h, {
      height: "fill",
      xstyle: styles.page,
      header,
      content,
      end: isNarrow
        ? undefined
        : LayoutPanel(h, {
            width: 400,
            padding: 0,
            hasDivider: true,
            role: "complementary",
            label: "Alerts and service breakdown",
          }).children(
            VStack(h, { gap: 0 }).children(
              AlertsFeed(h, true),
              Divider(h),
              ServiceBreakdown(h, rows, contextLabel, true),
            ),
          ),
    });
  },
});
