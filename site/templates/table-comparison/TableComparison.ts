import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  borderVars,
  colorVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Switch } from "astryx-effect/Switch.ts";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import {
  AudioLines as AudioLinesSvg,
  Box as BoxSvg,
  CircleCheck as CircleCheckSvg,
  CircleX as CircleXSvg,
  Cpu as CpuSvg,
  FileText as FileTextSvg,
  Image as ImageSvg,
  Plus as PlusSvg,
  Sparkles as SparklesSvg,
  Type as TypeSvg,
  Video as VideoSvg,
  Zap as ZapSvg,
} from "lucide-static";

const CircleCheck = svg(CircleCheckSvg);
const CircleX = svg(CircleXSvg);
const Plus = svg(PlusSvg);

type Modality = "text" | "image" | "audio" | "video" | "document";

/** Every modality, in the order each cell draws them. */
const MODALITIES: readonly {
  readonly id: Modality;
  readonly label: string;
  readonly icon: Glyph;
}[] = [
  { id: "text", label: "Text", icon: svg(TypeSvg) },
  { id: "image", label: "Image", icon: svg(ImageSvg) },
  { id: "audio", label: "Audio", icon: svg(AudioLinesSvg) },
  { id: "video", label: "Video", icon: svg(VideoSvg) },
  { id: "document", label: "Document", icon: svg(FileTextSvg) },
];

interface Model {
  readonly id: string;
  readonly name: string;
  readonly provider: string;
  /** Context window in tokens. */
  readonly context: number;
  /** The most tokens in one response. */
  readonly maxOutput: number;
  readonly cutoff: string;
  readonly inputModalities: readonly Modality[];
  readonly outputModalities: readonly Modality[];
  readonly hasOpenWeights: boolean;
  /** Prices are in dollars per million tokens. */
  readonly inputPrice: number;
  readonly outputPrice: number;
  readonly cachedPrice: number;
  /** Output tokens per second. */
  readonly speed: number;
  /** Seconds to the first token. */
  readonly latency: number;
  readonly mmlu: number;
  readonly humanEval: number;
  readonly math: number;
  /** Requests per minute. */
  readonly rateLimit: number;
  readonly hasStreaming: boolean;
  readonly hasTools: boolean;
  readonly hasFineTuning: boolean;
}

const MODELS: readonly Model[] = [
  {
    id: "atlas-4-flash",
    name: "Atlas 4 Flash",
    provider: "Northwind",
    context: 1_000_000,
    maxOutput: 65_536,
    cutoff: "Mar 2026",
    inputModalities: ["text", "image"],
    outputModalities: ["text"],
    hasOpenWeights: false,
    inputPrice: 0.1,
    outputPrice: 0.4,
    cachedPrice: 0.025,
    speed: 186,
    latency: 0.28,
    mmlu: 78.4,
    humanEval: 84.1,
    math: 71.2,
    rateLimit: 4000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: "atlas-4-pro",
    name: "Atlas 4 Pro",
    provider: "Northwind",
    context: 2_000_000,
    maxOutput: 131_072,
    cutoff: "Mar 2026",
    inputModalities: ["text", "image", "audio", "document"],
    outputModalities: ["text", "audio"],
    hasOpenWeights: false,
    inputPrice: 1.25,
    outputPrice: 5,
    cachedPrice: 0.31,
    speed: 74,
    latency: 0.62,
    mmlu: 88.7,
    humanEval: 93.4,
    math: 89.1,
    rateLimit: 1000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: "meridian-2-5-flash",
    name: "Meridian 2.5 Flash",
    provider: "Calder Labs",
    context: 1_048_576,
    maxOutput: 8192,
    cutoff: "Jan 2026",
    inputModalities: ["text", "image", "video"],
    outputModalities: ["text"],
    hasOpenWeights: false,
    inputPrice: 0.075,
    outputPrice: 0.3,
    cachedPrice: 0.019,
    speed: 214,
    latency: 0.24,
    mmlu: 76.9,
    humanEval: 81.7,
    math: 68.4,
    rateLimit: 2000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: "meridian-2-5-pro",
    name: "Meridian 2.5 Pro",
    provider: "Calder Labs",
    context: 2_097_152,
    maxOutput: 65_536,
    cutoff: "Jan 2026",
    inputModalities: ["text", "image", "audio", "video", "document"],
    outputModalities: ["text", "image", "audio"],
    hasOpenWeights: false,
    inputPrice: 1.25,
    outputPrice: 10,
    cachedPrice: 0.31,
    speed: 62,
    latency: 0.71,
    mmlu: 89.3,
    humanEval: 92.8,
    math: 91.6,
    rateLimit: 360,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: "orion-mini-3",
    name: "Orion Mini 3",
    provider: "Halcyon",
    context: 262_144,
    maxOutput: 32_768,
    cutoff: "Nov 2025",
    inputModalities: ["text"],
    outputModalities: ["text"],
    hasOpenWeights: true,
    inputPrice: 0.05,
    outputPrice: 0.2,
    cachedPrice: 0.012,
    speed: 248,
    latency: 0.19,
    mmlu: 71.2,
    humanEval: 74.6,
    math: 58.9,
    rateLimit: 8000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: "orion-3-ultra",
    name: "Orion 3 Ultra",
    provider: "Halcyon",
    context: 524_288,
    maxOutput: 65_536,
    cutoff: "Nov 2025",
    inputModalities: ["text", "image", "document"],
    outputModalities: ["text", "image"],
    hasOpenWeights: true,
    inputPrice: 0.9,
    outputPrice: 2.7,
    cachedPrice: 0.22,
    speed: 96,
    latency: 0.48,
    mmlu: 85.1,
    humanEval: 89.2,
    math: 82.3,
    rateLimit: 1200,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: "kestrel-v4-turbo",
    name: "Kestrel V4 Turbo",
    provider: "Sable AI",
    context: 400_000,
    maxOutput: 16_384,
    cutoff: "Feb 2026",
    inputModalities: ["text", "image", "document"],
    outputModalities: ["text"],
    hasOpenWeights: false,
    inputPrice: 0.3,
    outputPrice: 1.2,
    cachedPrice: 0.075,
    speed: 142,
    latency: 0.33,
    mmlu: 82.6,
    humanEval: 87.3,
    math: 77.8,
    rateLimit: 3000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: "kestrel-v4-lite",
    name: "Kestrel V4 Lite",
    provider: "Sable AI",
    context: 128_000,
    maxOutput: 8192,
    cutoff: "Feb 2026",
    inputModalities: ["text"],
    outputModalities: ["text"],
    hasOpenWeights: false,
    inputPrice: 0.04,
    outputPrice: 0.16,
    cachedPrice: 0.01,
    speed: 265,
    latency: 0.17,
    mmlu: 68.4,
    humanEval: 70.1,
    math: 54.2,
    rateLimit: 10_000,
    hasStreaming: true,
    hasTools: false,
    hasFineTuning: false,
  },
];

const modelOf = (id: string) => MODELS.find((model) => model.id === id);

const PROVIDER_ICON = new Map([
  ["Northwind", svg(CpuSvg)],
  ["Calder Labs", svg(SparklesSvg)],
  ["Halcyon", svg(ZapSvg)],
  ["Sable AI", svg(BoxSvg)],
]);

const MIN_COMPARED = 2;

// One locale on the server and in every browser, so both draw the same text.
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const price = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

const GROUPS = [
  "Overview",
  "Pricing",
  "Performance",
  "Availability",
  "Benchmarks",
  "Limits",
] as const;

/** A number, which can win its row. */
interface Figure {
  readonly _tag: "Figure";
  readonly get: (model: Model) => number;
  readonly better: "higher" | "lower";
  readonly format: Intl.NumberFormat;
  readonly unit?: string;
  /** Out of 100, with a bar. */
  readonly isScore?: boolean;
}

type SpecCell =
  | Figure
  | { readonly _tag: "Text"; readonly get: (model: Model) => string }
  | { readonly _tag: "Support"; readonly get: (model: Model) => boolean }
  | {
      readonly _tag: "Modalities";
      readonly get: (model: Model) => readonly Modality[];
    }
  | { readonly _tag: "Uptime" };

/** One criterion, read from every model. */
interface Spec {
  readonly id: string;
  readonly group: (typeof GROUPS)[number];
  readonly label: string;
  readonly cell: SpecCell;
}

const SPECS: readonly Spec[] = [
  {
    id: "provider",
    group: "Overview",
    label: "Provider",
    cell: { _tag: "Text", get: (m) => m.provider },
  },
  {
    id: "context",
    group: "Overview",
    label: "Context window",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.context,
      format: compact,
      unit: "tokens",
    },
  },
  {
    id: "max-output",
    group: "Overview",
    label: "Max output",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.maxOutput,
      format: compact,
      unit: "tokens",
    },
  },
  {
    id: "cutoff",
    group: "Overview",
    label: "Knowledge cutoff",
    cell: { _tag: "Text", get: (m) => m.cutoff },
  },
  {
    id: "input-modalities",
    group: "Overview",
    label: "Input modalities",
    cell: { _tag: "Modalities", get: (m) => m.inputModalities },
  },
  {
    id: "output-modalities",
    group: "Overview",
    label: "Output modalities",
    cell: { _tag: "Modalities", get: (m) => m.outputModalities },
  },
  {
    id: "open-weights",
    group: "Overview",
    label: "Open weights",
    cell: { _tag: "Support", get: (m) => m.hasOpenWeights },
  },
  {
    id: "input-price",
    group: "Pricing",
    label: "Input",
    cell: {
      _tag: "Figure",
      better: "lower",
      get: (m) => m.inputPrice,
      format: price,
      unit: "/1M",
    },
  },
  {
    id: "output-price",
    group: "Pricing",
    label: "Output",
    cell: {
      _tag: "Figure",
      better: "lower",
      get: (m) => m.outputPrice,
      format: price,
      unit: "/1M",
    },
  },
  {
    id: "cached-price",
    group: "Pricing",
    label: "Cached input",
    cell: {
      _tag: "Figure",
      better: "lower",
      get: (m) => m.cachedPrice,
      format: price,
      unit: "/1M",
    },
  },
  {
    id: "blended-price",
    group: "Pricing",
    label: "Blended (3:1)",
    cell: {
      _tag: "Figure",
      better: "lower",
      get: (m) => (m.inputPrice * 3 + m.outputPrice) / 4,
      format: price,
      unit: "/1M",
    },
  },
  {
    id: "speed",
    group: "Performance",
    label: "Output speed",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.speed,
      format: whole,
      unit: "tok/s",
    },
  },
  {
    id: "latency",
    group: "Performance",
    label: "Time to first token",
    cell: {
      _tag: "Figure",
      better: "lower",
      get: (m) => m.latency,
      format: decimal,
      unit: "sec",
    },
  },
  {
    id: "mmlu",
    group: "Benchmarks",
    label: "MMLU-Pro",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.mmlu,
      format: decimal,
      isScore: true,
    },
  },
  {
    id: "human-eval",
    group: "Benchmarks",
    label: "HumanEval",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.humanEval,
      format: decimal,
      isScore: true,
    },
  },
  {
    id: "math",
    group: "Benchmarks",
    label: "MATH",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.math,
      format: decimal,
      isScore: true,
    },
  },
  {
    id: "rate-limit",
    group: "Limits",
    label: "Rate limit",
    cell: {
      _tag: "Figure",
      better: "higher",
      get: (m) => m.rateLimit,
      format: whole,
      unit: "/min",
    },
  },
  {
    id: "streaming",
    group: "Limits",
    label: "Streaming",
    cell: { _tag: "Support", get: (m) => m.hasStreaming },
  },
  {
    id: "tools",
    group: "Limits",
    label: "Function calling",
    cell: { _tag: "Support", get: (m) => m.hasTools },
  },
  {
    id: "fine-tuning",
    group: "Limits",
    label: "Fine-tuning",
    cell: { _tag: "Support", get: (m) => m.hasFineTuning },
  },
  {
    id: "usage",
    group: "Availability",
    label: "Uptime (30d)",
    cell: { _tag: "Uptime" },
  },
];

const styles = stylex.create({
  // The wash fills the cell: these undo and restore the padding of the
  // table's `spacious` density.
  best: {
    backgroundColor: colorVars["--color-background-blue"],
    boxSizing: "content-box",
    marginBlock: `calc(-1 * ${spacingVars["--spacing-3"]})`,
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
  },
  tableFrame: { width: "100%", maxWidth: "100%", minWidth: 0 },
  // Pinned after the group's toggle.
  groupHeading: {
    position: "sticky",
    insetInlineStart: spacingVars["--spacing-6"],
    width: "fit-content",
  },
  plainButton: {
    display: "inline-flex",
    padding: 0,
    borderWidth: 0,
    borderRadius: 4,
    backgroundColor: "transparent",
    color: "inherit",
    outlineOffset: 2,
    outline: {
      default: "none",
      ":focus-visible": `${borderVars["--border-width"]} solid ${colorVars["--color-accent"]}`,
    },
  },
  days: { display: "flex", width: "100%", height: 28 },
  // The gap between bars is the day's own, so the pointer is always on a day.
  day: { flex: "1 1 0", minWidth: 0 },
  bar: { width: "calc(100% - 2px)", height: "100%", borderRadius: 2 },
  operational: { backgroundColor: colorVars["--color-text-success"] },
  degraded: { backgroundColor: colorVars["--color-text-warning"] },
  outage: { backgroundColor: colorVars["--color-text-error"] },
});

const classOf = (...style: readonly stylex.StyleXStyles[]) =>
  stylex.props(...style).className ?? "";

const UPTIME_DAYS = 30;
/** Fixed, so the server and every browser draw the same dates. */
const UPTIME_END = Date.UTC(2026, 8, 7);
const DAY_MS = 86_400_000;

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const uptimeFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const STATUSES = ["operational", "degraded", "outage"] as const;

const statusOf = (uptime: number): (typeof STATUSES)[number] =>
  uptime >= 99.95 ? "operational" : uptime >= 99 ? "degraded" : "outage";

/** A month of daily uptime per model: the same every time, no two alike. */
const uptimeOf = (id: string) => {
  let state = 0;
  for (const char of id)
    state = Math.imul(state, 31) + (char.codePointAt(0) ?? 0);
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return Math.abs(state % 1000) / 1000;
  };
  const roughness = next();
  const outages = 0.01 + roughness * 0.05;
  const degraded = outages + 0.03 + roughness * 0.09;
  return Array.from({ length: UPTIME_DAYS }, (_, index) => {
    const roll = next();
    const uptime =
      roll < outages
        ? 96.5 + next() * 2.4
        : roll < degraded
          ? 99 + next() * 0.9
          : 99.95 + next() * 0.05;
    return {
      date: dayFormat.format(UPTIME_END - (UPTIME_DAYS - 1 - index) * DAY_MS),
      uptime,
      status: statusOf(uptime),
    };
  });
};

const UPTIME = new Map(MODELS.map(({ id }) => [id, uptimeOf(id)]));

const UptimeMessage = UiSchema.TaggedEnum({
  PointedAtDay: { day: Schema.Int },
  LeftDays: {},
});

/** A bar per day, with the month's average, or the pointed day's uptime. */
const UptimeStrip = Html.component({
  name: "UptimeStrip",
  props: Schema.Struct({ modelId: Schema.String }),
  model: Schema.Struct({ day: Schema.NullOr(Schema.Int) }),
  message: UptimeMessage,
  restore: false,
}).make({
  init: () => ({ day: null }),
  update: {
    PointedAtDay: ($, { day }) => $.evolve({ day: () => day }),
    LeftDays: ($) => $.evolve({ day: () => null }),
  },
  view: (h, model) => {
    const days = UPTIME.get(h.props.modelId) ?? [];
    const pointed = model.day === null ? undefined : days[model.day];
    const average =
      days.reduce((total, { uptime }) => total + uptime, 0) / days.length;
    const tally = STATUSES.map(
      (status) =>
        [status, days.filter((day) => day.status === status).length] as const,
    )
      .filter(([, count]) => count > 0)
      .map(([status, count]) => `${String(count)} ${status}`)
      .join(", ");
    return VStack(h, { gap: 1, hAlign: "end", width: "100%" }).children(
      VisuallyHidden(h).children(`Last ${String(UPTIME_DAYS)} days: ${tally}.`),
      HStack(h, { height: 24, vAlign: "center" }).children(
        Text(h, { type: "body" }).children(
          pointed === undefined
            ? `${uptimeFormat.format(average)}% average`
            : `${pointed.date} · ${uptimeFormat.format(pointed.uptime)}% · ${pointed.status}`,
        ),
      ),
      h.div
        .class(classOf(styles.days))
        .attr("aria-hidden", "true")
        .on("pointerleave", UptimeMessage.LeftDays())
        .children(
          ...days.map(({ status }, day) =>
            h.div
              .class(classOf(styles.day))
              .on("pointerenter", UptimeMessage.PointedAtDay({ day }))
              .children(h.div.class(classOf(styles.bar, styles[status]))),
          ),
        ),
    );
  },
});

const AddModel = Html.ref("TableComparison.addModel", "button");

const TableComparisonMessage = UiSchema.TaggedEnum({
  PickedModel: { slot: Schema.Int, model: Schema.String },
  ClearedModel: { slot: Schema.Int },
  PressedAdd: {},
  ToggledHighlight: { isOn: Schema.Boolean },
  ToggledGroups: { groups: Schema.Array(Schema.String) },
});
type Message = typeof TableComparisonMessage.Type;

/** A cell's one line, on the edge the figures share. */
const line = (h: Html.H<Message>, isBest = false) =>
  HStack(h, {
    gap: 1,
    vAlign: "center",
    hAlign: "end",
    height: 24,
    xstyle: isBest && styles.best,
  });

const modalities = (
  h: Html.H<Message>,
  key: string,
  supported: readonly Modality[],
) => {
  const explanation = MODALITIES.map(
    ({ id, label }) =>
      `${label}: ${supported.includes(id) ? "supported" : "not supported"}`,
  ).join("; ");
  return line(h).children(
    Tooltip(h, {
      key,
      content: explanation,
      touchTrigger: "tap",
      view: (tooltip) =>
        tooltip
          .trigger(h.button)
          .class(classOf(styles.plainButton))
          .attr("type", "button")
          .attr("aria-label", explanation)
          .children(
            HStack(h, { gap: 3, vAlign: "center" }).children(
              ...MODALITIES.map(({ id, icon }) =>
                Icon(h, {
                  icon,
                  size: "md",
                  color: supported.includes(id) ? "primary" : "disabled",
                }),
              ),
            ),
          ),
    }),
  );
};

const figure = (
  h: Html.H<Message>,
  key: string,
  { format, unit, isScore }: Figure,
  value: number,
  isBest: boolean,
) => {
  const text = format.format(value);
  return line(h, isBest).children(
    isScore === true &&
      HStack(h, { width: 56, vAlign: "center" }).children(
        ProgressBar(h, {
          key,
          label: `Score ${text} out of 100`,
          isLabelHidden: true,
          props: { value },
        }),
      ),
    Text(h, {
      type: "large",
      hasTabularNumbers: true,
      weight: isBest ? "semibold" : "normal",
    }).children(text),
    unit !== undefined &&
      Text(h, {
        type: "large",
        weight: "normal",
        color: isBest ? "primary" : "secondary",
      }).children(unit),
    isBest && VisuallyHidden(h).children("(best)"),
  );
};

/** The best of the compared models, so each swap ranks the row anew. */
const bestOf = ({ get, better }: Figure, compared: readonly Model[]) =>
  Math[better === "higher" ? "max" : "min"](...compared.map(get));

const specCell = (
  h: Html.H<Message>,
  { id, cell }: Spec,
  model: Model,
  compared: readonly Model[],
  isHighlightOn: boolean,
) => {
  const key = `${id}-${model.id}`;
  return Match.valueTags(cell, {
    Figure: (spec) => {
      const value = spec.get(model);
      const isBest = isHighlightOn && value === bestOf(spec, compared);
      return figure(h, key, spec, value, isBest);
    },
    Text: ({ get }) =>
      line(h).children(
        Text(h, { type: "large", weight: "normal" }).children(get(model)),
      ),
    Support: ({ get }) =>
      line(h).children(
        get(model)
          ? Icon(h, {
              icon: CircleCheck,
              color: "success",
              label: "Supported",
            })
          : Icon(h, { icon: CircleX, color: "error", label: "Not supported" }),
      ),
    Modalities: ({ get }) => modalities(h, key, get(model)),
    Uptime: () => UptimeStrip(h, { key, props: { modelId: model.id } }),
  });
};

const modelOption = (h: Html.H<Message>, id: string) => {
  const model = modelOf(id);
  const icon = model && PROVIDER_ICON.get(model.provider);
  return (
    model !== undefined &&
    HStack(h, { gap: 2, vAlign: "center" }).children(
      icon && Icon(h, { icon, size: "sm", color: "secondary" }),
      VStack(h, { gap: 0 }).children(
        Text(h).children(model.name),
        Text(h, { type: "supporting" }).children(model.provider),
      ),
    )
  );
};

export const TableComparison = Html.component({
  name: "TableComparison",
  model: Schema.Struct({
    /** The compared models' ids, a column each. */
    compared: Schema.Array(Schema.String),
    isHighlightOn: Schema.Boolean,
    collapsedGroups: Schema.Array(Schema.String),
  }),
  message: TableComparisonMessage,
}).make({
  init: () => ({
    compared: ["atlas-4-flash", "meridian-2-5-flash", "kestrel-v4-turbo"],
    isHighlightOn: true,
    collapsedGroups: [],
  }),
  update: {
    PickedModel: ($, { slot, model }) =>
      $.evolve({ compared: (ids) => ids.with(slot, model) }),
    ClearedModel: ($, { slot }) => {
      const cleared = $.evolve({ compared: (ids) => ids.toSpliced(slot, 1) });
      // The last column goes, and the focused selector with it.
      return slot === $.model.compared.length - 1
        ? cleared.run(
            HtmlCommand.Focus.make({ ref: AddModel }).pipe(Command.asNoop),
          )
        : cleared;
    },
    PressedAdd: ($) =>
      $.evolve({
        compared: (ids) => {
          const next = MODELS.find(({ id }) => !ids.includes(id));
          return next === undefined ? ids : [...ids, next.id];
        },
      }),
    ToggledHighlight: ($, { isOn }) => $.evolve({ isHighlightOn: () => isOn }),
    ToggledGroups: ($, { groups }) =>
      $.evolve({ collapsedGroups: () => groups }),
  },
  view: (h, { compared: ids, isHighlightOn, collapsedGroups }) => {
    const compared = ids.flatMap((id) => modelOf(id) ?? []);

    const modelColumn = (
      model: Model,
      slot: number,
    ): TableColumn<Spec, Message> => ({
      key: `slot-${String(slot)}`,
      width: proportional(1, { minWidth: 236 }),
      align: "end",
      header: HStack(h, { vAlign: "center", width: "100%" }).children(
        VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
          Selector(h, {
            key: `slot-${String(slot)}`,
            label: `Model ${String(slot + 1)}`,
            isLabelHidden: true,
            size: "lg",
            hasClear: ids.length > MIN_COMPARED,
            props: {
              value: model.id,
              items: MODELS.map(({ id, name }) => ({
                value: id,
                label: name,
                disabled: id !== model.id && ids.includes(id),
              })),
            },
            renderOption: ({ value }) => modelOption(h, value),
            onEmit: {
              Picked: ({ value }) =>
                typeof value === "string"
                  ? TableComparisonMessage.PickedModel({ slot, model: value })
                  : TableComparisonMessage.ClearedModel({ slot }),
            },
          }),
        ),
      ),
      renderCell: (spec) => specCell(h, spec, model, compared, isHighlightOn),
    });

    return Layout(h, {
      height: "auto",
      contentWidth: 1440,
      header: LayoutHeader(
        h,
        { padding: 4 },
        HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
          Heading(h, {
            level: 1,
            xstyle: stackItem({ size: "fill" }),
          }).children("Compare models"),
          Switch(h, {
            key: "highlight",
            label: "Highlight best",
            size: "sm",
            props: { checked: isHighlightOn },
            onToggle: ({ checked }) =>
              TableComparisonMessage.ToggledHighlight({ isOn: checked }),
          }),
          Button(h, {
            label: "Add model",
            variant: "secondary",
            icon: Icon(h, { icon: Plus, size: "sm" }),
            props: {
              disabled: ids.length === MODELS.length,
              focusableWhenDisabled: true,
            },
            onPress: TableComparisonMessage.PressedAdd(),
          }).ref(AddModel),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 4 }).children(
        Card(h, { padding: 4, xstyle: styles.tableFrame }).children(
          Table(h, {
            "aria-label": "Models",
            data: SPECS,
            columns: [
              {
                key: "spec",
                header: "Models",
                width: pixel(220),
                renderCell: ({ label }) =>
                  HStack(h, { vAlign: "center", height: 24 }).children(
                    Text(h, { type: "label", color: "secondary" }).children(
                      label,
                    ),
                  ),
              },
              ...compared.map(modelColumn),
            ],
            idKey: "id",
            density: "spacious",
            dividers: "grid",
            stickyColumns: { startKeys: ["spec"] },
            groupedRows: {
              groupBy: ({ group }) => group,
              groupOrder: GROUPS,
              collapsedGroups,
              onCollapsedGroupsChange: (groups) =>
                TableComparisonMessage.ToggledGroups({ groups }),
              renderGroupHeader: ({ key }) =>
                Heading(h, {
                  level: 3,
                  accessibilityLevel: 2,
                  xstyle: styles.groupHeading,
                }).children(key),
            },
          }),
        ),
      ),
    });
  },
});
