// Copyright (c) Meta Platforms, Inc. and affiliates.
// Incident data and labels from Astryx 0.7.35 templates/pages/incident-console/page.tsx.

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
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
import { MetadataList } from "astryx-effect/MetadataList.ts";
import {
  createPowerSearchConfig,
  PowerSearch,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import { BellRing, Plus } from "lucide-static";

const Status = Schema.Literals(["investigating", "mitigated", "resolved"]);
type Status = typeof Status.Type;
type Severity = "sev1" | "sev2" | "sev3";
interface TimelineEvent {
  at: string;
  label: string;
  detail: string;
}

interface Incident {
  id: string;
  title: string;
  service: string;
  severity: Severity;
  status: Status;
  commander: string;
  startedAt: string;
  impact: string;
  timeline: TimelineEvent[];
}

const INCIDENTS: Incident[] = [
  {
    id: "INC-2417",
    title: "Checkout API elevated 5xx rate",
    service: "checkout-api",
    severity: "sev1",
    status: "investigating",
    commander: "Priya Raman",
    startedAt: "2026-06-30T21:14:00Z",
    impact: "12% of checkout requests failing in us-east",
    timeline: [
      {
        at: "2026-06-30T21:14:00Z",
        label: "Incident declared",
        detail: "Paging monitor: checkout-api 5xx > 5% for 10m",
      },
      {
        at: "2026-06-30T21:19:00Z",
        label: "Commander assigned",
        detail: "Priya Raman took command",
      },
      {
        at: "2026-06-30T21:31:00Z",
        label: "Suspect identified",
        detail: "Deploy 8f31c2 correlates with error onset",
      },
    ],
  },
  {
    id: "INC-2416",
    title: "Search indexing lag above 30 minutes",
    service: "search-indexer",
    severity: "sev2",
    status: "investigating",
    commander: "Marcus Webb",
    startedAt: "2026-06-30T19:42:00Z",
    impact: "New listings not searchable; stale results served",
    timeline: [
      {
        at: "2026-06-30T19:42:00Z",
        label: "Incident declared",
        detail: "Indexing lag alarm crossed 30m threshold",
      },
      {
        at: "2026-06-30T20:05:00Z",
        label: "Mitigation attempted",
        detail: "Doubled indexer worker pool; lag still climbing",
      },
    ],
  },
  {
    id: "INC-2415",
    title: "Webhook delivery retries exhausting queue",
    service: "webhooks",
    severity: "sev3",
    status: "investigating",
    commander: "Ana Duarte",
    startedAt: "2026-06-30T18:20:00Z",
    impact: "Third-party webhook delivery delayed up to 15m",
    timeline: [
      {
        at: "2026-06-30T18:20:00Z",
        label: "Incident declared",
        detail: "Queue depth alarm on webhook-delivery",
      },
    ],
  },
  {
    id: "INC-2414",
    title: "Payments settlement job stalled",
    service: "payments",
    severity: "sev1",
    status: "mitigated",
    commander: "Priya Raman",
    startedAt: "2026-06-30T14:03:00Z",
    impact: "Settlement batch delayed; no customer-visible impact",
    timeline: [
      {
        at: "2026-06-30T14:03:00Z",
        label: "Incident declared",
        detail: "Settlement job heartbeat missed twice",
      },
      {
        at: "2026-06-30T14:26:00Z",
        label: "Mitigated",
        detail: "Job restarted on standby worker; batch draining",
      },
    ],
  },
  {
    id: "INC-2413",
    title: "CDN cache hit ratio degraded in eu-west",
    service: "edge-cdn",
    severity: "sev2",
    status: "mitigated",
    commander: "Tom Okafor",
    startedAt: "2026-06-30T11:47:00Z",
    impact: "Origin load 3x baseline; p95 latency +180ms in EU",
    timeline: [
      {
        at: "2026-06-30T11:47:00Z",
        label: "Incident declared",
        detail: "Cache hit ratio dropped below 80%",
      },
      {
        at: "2026-06-30T12:12:00Z",
        label: "Mitigated",
        detail: "Rolled back cache-key config change",
      },
    ],
  },
  {
    id: "INC-2412",
    title: "Login rate limiting misfiring for SSO users",
    service: "auth",
    severity: "sev2",
    status: "resolved",
    commander: "Ana Duarte",
    startedAt: "2026-06-29T22:31:00Z",
    impact: "SSO users intermittently blocked at login",
    timeline: [
      {
        at: "2026-06-29T22:31:00Z",
        label: "Incident declared",
        detail: "Support surge: SSO login failures",
      },
      {
        at: "2026-06-29T23:02:00Z",
        label: "Mitigated",
        detail: "Raised limiter threshold for SSO IdP ranges",
      },
      {
        at: "2026-06-30T09:15:00Z",
        label: "Resolved",
        detail: "Limiter keying fixed to per-user; monitors green 8h",
      },
    ],
  },
  {
    id: "INC-2411",
    title: "Notification digests sent twice",
    service: "notifications",
    severity: "sev3",
    status: "resolved",
    commander: "Marcus Webb",
    startedAt: "2026-06-29T08:12:00Z",
    impact: "Duplicate daily digest for ~40k users",
    timeline: [
      {
        at: "2026-06-29T08:12:00Z",
        label: "Incident declared",
        detail: "Duplicate-send reports from support",
      },
      {
        at: "2026-06-29T10:40:00Z",
        label: "Resolved",
        detail: "Dedup key restored in scheduler; backfill verified",
      },
    ],
  },
];

const STATUS_LABEL: Record<Status, string> = {
  investigating: "Investigating",
  mitigated: "Mitigated",
  resolved: "Resolved",
};

const NEXT_STATUS: Record<Status, Status> = {
  investigating: "mitigated",
  mitigated: "resolved",
  resolved: "investigating",
};

const NEXT_ACTION_LABEL: Record<Status, string> = {
  investigating: "Mark mitigated",
  mitigated: "Resolve",
  resolved: "Reopen",
};

const STATUS_TOKEN_COLOR: Record<Status, "red" | "yellow" | "green"> = {
  investigating: "red",
  mitigated: "yellow",
  resolved: "green",
};

const SEVERITY_DOT: Record<Severity, "error" | "warning" | "neutral"> = {
  sev1: "error",
  sev2: "warning",
  sev3: "neutral",
};

const SERVICE_VALUES = [
  { value: "checkout-api", label: "checkout-api" },
  { value: "search-indexer", label: "search-indexer" },
  { value: "webhooks", label: "webhooks" },
  { value: "payments", label: "payments" },
  { value: "edge-cdn", label: "edge-cdn" },
  { value: "auth", label: "auth" },
  { value: "notifications", label: "notifications" },
];

const SEVERITY_VALUES = [
  { value: "sev1", label: "SEV1" },
  { value: "sev2", label: "SEV2" },
  { value: "sev3", label: "SEV3" },
];

const fieldDefs = [
  { key: "title", type: "string", label: "Title" },
  {
    key: "service",
    type: "enum",
    label: "Service",
    enumValues: SERVICE_VALUES,
  },
  {
    key: "severity",
    type: "enum",
    label: "Severity",
    enumValues: SEVERITY_VALUES,
  },
  { key: "commander", type: "string", label: "Commander" },
] as const;

const { config, applyFilters } = createPowerSearchConfig(
  fieldDefs,
  "Incidents",
);
const add = svg(Plus);
const notification = svg(BellRing);
const styles = stylex.create({
  group: { backgroundColor: colorVars["--color-background-muted"] },
  fill: { minHeight: 0 },
});
const Message = UiSchema.TaggedEnum({
  ChangedFilters: { filters: Schema.Array(PowerSearchFilter) },
  PickedStatus: { value: Schema.String },
  Selected: { id: Schema.String },
  Advanced: { id: Schema.String, status: Status },
  ChangedViewport: { narrow: Schema.Boolean },
  Resized: { size: Schema.Number },
  Closed: {},
  Demo: { id: Schema.String, body: Schema.String },
});
type H = Html.H<typeof Message.Type>;
const statusToken = (h: H, status: Status) =>
  Token(h, {
    size: "sm",
    color: STATUS_TOKEN_COLOR[status],
    label: STATUS_LABEL[status],
  });
const inspector = (h: H, incident: Incident, narrow: boolean) => {
  const {
    id,
    status,
    severity,
    service,
    commander,
    impact,
    startedAt,
    title,
    timeline,
  } = incident;
  const body = (text: string) => Text(h, { type: "body" }).children(text);
  return VStack(h, {
    gap: 4,
    padding: narrow ? 0 : 4,
    height: narrow ? undefined : "100%",
    isScrollable: !narrow,
  }).children(
    VStack(h, { gap: 2 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        StatusDot(h, {
          variant: SEVERITY_DOT[severity],
          label: severity.toUpperCase(),
        }),
        Text(h, { type: "supporting", color: "secondary" }).children(id),
        statusToken(h, status),
      ),
      Heading(h, { level: 2 }).children(title),
    ),
    HStack(h, { gap: 2 }).children(
      Button(h, {
        label: NEXT_ACTION_LABEL[status],
        size: "sm",
        onPress: Message.Advanced({ id, status: NEXT_STATUS[status] }),
      }),
      Button(h, {
        label: "Escalate",
        variant: "secondary",
        size: "sm",
        onPress: Message.Demo({
          id: `escalate-${id}`,
          body: `Demo: escalating ${id} to the next on-call tier would start here`,
        }),
      }),
    ),
    Divider(h),
    MetadataList(
      h,
      { columns: "single", label: { position: "start", width: 96 } },
      [
        { label: "Service", children: body(service) },
        { label: "Severity", children: body(severity.toUpperCase()) },
        { label: "Commander", children: body(commander) },
        {
          label: "Started",
          children: Timestamp(h, {
            key: "started",
            value: startedAt,
            format: "date_time",
          }),
        },
        { label: "Impact", children: body(impact) },
      ],
    ),
    Divider(h),
    VStack(h, { gap: 2 }).children(
      Heading(h, { level: 3 }).children("Timeline"),
      List(
        h,
        { density: "compact" },
        timeline.map(({ label, detail, at }) => ({
          label,
          description: detail,
          endContent: Timestamp(h, {
            key: `${id}-${at}`,
            value: at,
            format: "time",
            color: "secondary",
          }),
        })),
      ),
    ),
  );
};
const rows = (
  h: H,
  visible: readonly Incident[],
  selected: string | null,
  narrow: boolean,
) => {
  if (visible.length === 0)
    return EmptyState(h, {
      title: "No matching incidents",
      description: "Adjust the status filter or clear search filters.",
      icon: Icon(h, { icon: notification, size: "lg" }),
    });
  return Status.literals.map((status) => {
    const items = visible.filter((item) => item.status === status);
    if (items.length === 0) return null;
    return VStack(h, { gap: 0 }).children(
      HStack(h, {
        gap: 2,
        vAlign: "center",
        paddingBlock: 2,
        paddingInline: 3,
        xstyle: styles.group,
      }).children(
        Text(h, { type: "label", color: "secondary" }).children(
          STATUS_LABEL[status],
        ),
        Text(h, { type: "supporting", color: "secondary" }).children(
          String(items.length),
        ),
      ),
      List(
        h,
        { density: "compact", hasDividers: true },
        items.map(({ title, id, service, impact, severity, startedAt }) => ({
          label: title,
          description: `${id} · ${service} · ${impact}`,
          startContent: StatusDot(h, {
            variant: SEVERITY_DOT[severity],
            label: severity.toUpperCase(),
            isPulsing: severity === "sev1" && status === "investigating",
          }),
          endContent: HStack(h, { gap: 3, vAlign: "center" }).children(
            narrow ? null : statusToken(h, status),
            Timestamp(h, {
              key: id,
              value: startedAt,
              format: "date_time",
              color: "secondary",
            }),
          ),
          onPress: Message.Selected({ id }),
          isSelected: id === selected,
        })),
      ),
    );
  });
};
export const IncidentConsole = Html.component({
  name: "IncidentConsole",
  model: Schema.Struct({
    statuses: Schema.Record(Schema.String, Status),
    selectedId: Schema.String,
    filters: Schema.Array(PowerSearchFilter),
    status: Schema.String,
    narrow: Schema.Boolean,
    open: Schema.Boolean,
    width: Schema.Number,
  }),
  message: Message,
}).make({
  init: () => ({
    statuses: {},
    selectedId: INCIDENTS[0].id,
    filters: [],
    status: "all",
    narrow: false,
    open: false,
    width: 380,
  }),
  update: {
    ChangedFilters: ($, { filters }) => $.evolve({ filters: () => filters }),
    PickedStatus: ($, { value }) => $.evolve({ status: () => value }),
    Selected: ($, { id }) =>
      $.evolve({ selectedId: () => id, open: $.model.narrow }),
    Advanced: ($, { id, status }) =>
      $.evolve({ statuses: (current) => ({ ...current, [id]: status }) }),
    ChangedViewport: ($, { narrow }) => $.evolve({ narrow, open: false }),
    Resized: ($, { size }) => $.evolve({ width: size }),
    Closed: ($) => $.evolve({ open: false }),
    Demo: ($, { id, body }) =>
      $.send(ToastProvider, showToast({ uniqueID: id, body })),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(max-width: 1024px)", (narrow) =>
      Message.ChangedViewport({ narrow }),
    ),
  ],
  view: (h, { statuses, selectedId, filters, status, narrow, open, width }) => {
    const incidents = INCIDENTS.map((item) => ({
      ...item,
      status: statuses[item.id] ?? item.status,
    }));
    const selected =
      incidents.find((item) => item.id === selectedId) ?? incidents[0];
    const visible = applyFilters(filters, incidents).filter(
      (item) => status === "all" || item.status === status,
    );
    const count = incidents.filter(
      (item) => item.status === "investigating",
    ).length;
    const resizable = { size: width, minSize: 320, maxSize: 480 };
    const header = HStack(h, {
      gap: 3,
      vAlign: "center",
      wrap: "wrap",
    }).children(
      HStack(h, {
        gap: 2,
        vAlign: "center",
        xstyle: stackItem({ size: "fill" }),
      }).children(
        Heading(h, { level: 1 }).children("Incidents"),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${String(count)} investigating`,
        ),
      ),
      SegmentedControl(
        h,
        {
          label: "Filter by status",
          size: "sm",
          props: { value: status },
          onEmit: { Picked: ({ value }) => Message.PickedStatus({ value }) },
        },
        [
          { value: "all", label: "All" },
          ...Status.literals.map((value) => ({
            value,
            label: STATUS_LABEL[value],
          })),
        ],
      ),
      Button(h, {
        label: "Declare incident",
        icon: Icon(h, { icon: add, size: "sm" }),
        size: "sm",
        onPress: Message.Demo({
          id: "declare-incident",
          body: "Demo: declaring an incident would open here",
        }),
      }),
    );
    return Layout(h, {
      height: "fill",
      header: LayoutHeader(h, { hasDivider: true }, header),
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        VStack(h, { height: "100%", gap: 0, xstyle: styles.fill }).children(
          VStack(h, { padding: 3 }).children(
            PowerSearch(h, {
              config,
              label: "Search incidents",
              placeholder: "Search incidents...",
              resultCount: visible.length,
              props: { filters },
              onEmit: {
                Changed: ({ filters: next }) =>
                  Message.ChangedFilters({ filters: next }),
              },
            }),
          ),
          VStack(h, {
            gap: 0,
            isScrollable: true,
            xstyle: [stackItem({ size: "fill" }), styles.fill],
          }).children(
            rows(h, visible, narrow && !open ? null : selected.id, narrow),
          ),
        ),
        narrow
          ? BottomSheet(
              h,
              {
                label: selected.title,
                padding: 4,
                props: { open },
                onEmit: {
                  RequestedOpen: () => undefined,
                  RequestedClose: () => Message.Closed(),
                  Settled: () => undefined,
                  Snapped: () => undefined,
                },
              },
              () => inspector(h, selected, true),
            )
          : null,
      ),
      end: narrow
        ? undefined
        : [
            ResizeHandle(h, {
              resizable,
              isReversed: true,
              hasDivider: true,
              isAlwaysVisible: false,
              label: "Resize inspector",
              onEmit: {
                Resized: ({ size }) => Message.Resized({ size }),
                Committed: () => undefined,
                Toggled: () => undefined,
              },
            }),
            LayoutPanel(h, {
              resizable,
              padding: 0,
              role: "complementary",
              label: "Incident details",
            }).children(inspector(h, selected, false)),
          ],
    });
  },
});
