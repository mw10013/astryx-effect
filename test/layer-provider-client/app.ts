import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Autocomplete } from "#astryx-effect/Autocomplete.ts";
import { Chart } from "#astryx-effect/Chart.ts";
import { bar } from "#astryx-effect/chartMarks.ts";
import { ComplexSelector } from "#astryx-effect/ComplexSelector.ts";
import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import { DateInput } from "#astryx-effect/DateInput.ts";
import { DateRangeInput } from "#astryx-effect/DateRangeInput.ts";
import { DropdownMenu } from "#astryx-effect/DropdownMenu.ts";
import { Heading } from "#astryx-effect/Heading.ts";
import { HoverCard } from "#astryx-effect/HoverCard.ts";
import { InfoTip } from "#astryx-effect/InfoTip.ts";
import { LayerProvider } from "#astryx-effect/LayerProvider.ts";
import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import { Popover } from "#astryx-effect/Popover.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { pixel, Table } from "#astryx-effect/Table.ts";
import { TabMenu } from "#astryx-effect/TabMenu.ts";
import { Timestamp } from "#astryx-effect/Timestamp.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "#astryx-effect/Toast.ts";
import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import { TopNavMenu } from "#astryx-effect/TopNavMenu.ts";
import { TransferListSelector } from "#astryx-effect/TransferListSelector.ts";
import { Typeahead } from "#astryx-effect/Typeahead.ts";

const query = new URLSearchParams(location.search);

const AppMessage = UiSchema.TaggedEnum({ Opened: {}, Closed: {}, Grew: {} });
type AppMessage = typeof AppMessage.Type;
type H = Html.H<AppMessage>;

const ITEMS = [
  { value: "ada", label: "Ada Lovelace, mathematician and writer" },
  { value: "grace", label: "Grace Hopper, computer scientist" },
];
const LONG_TEXT = "The median of twelve runs on the build machine";
const DAY = DateTime.makeUnsafe("2026-12-04T00:00:00Z");

const onOpen = {
  RequestedOpen: () => AppMessage.Opened(),
  RequestedClose: () => AppMessage.Closed(),
  Settled: () => undefined,
};
const onMenu = {
  ...onOpen,
  Picked: () => undefined,
  Highlighted: () => undefined,
  RequestedQuery: () => undefined,
};

const table = (h: H) =>
  h.div.style({ width: "90px" }).children(
    Table(h, {
      data: [{ id: "ada", name: LONG_TEXT }],
      idKey: "id",
      textOverflow: "truncate",
      sortable: { sort: [], onSortChange: () => AppMessage.Closed() },
      columns: [
        { key: "name", header: "Name", width: pixel(90), sortable: true },
      ],
    }),
  );

const PORTS: Record<string, (h: H, open: boolean) => View.Input<AppMessage>> = {
  Popover: (h, open) =>
    Popover(h, {
      label: "Prompts",
      content: h.div.style({ width: "200px", height: "100px" }),
      props: { open },
      onEmit: onOpen,
      view: (popover) =>
        popover.trigger({ element: h.button }).children("Open"),
    }),
  HoverCard: (h, open) =>
    HoverCard(h, {
      content: LONG_TEXT,
      props: { open },
      onEmit: onOpen,
      view: (card) => card.trigger().attr("href", "#ada").children("Ada"),
    }),
  Tooltip: (h) =>
    Tooltip(h, {
      content: LONG_TEXT,
      view: ({ trigger }) => trigger(h.button).children("42 ms"),
    }),
  InfoTip: (h) => InfoTip(h, { content: LONG_TEXT }),
  Heading: (h) =>
    h.div.style({ width: "120px" }).children(
      Heading(h, {
        level: 2,
        maxLines: 1,
        hasTruncateTooltip: true,
      }).children(LONG_TEXT),
    ),
  Timestamp: (h) => Timestamp(h, { value: DAY, format: "relative" }),
  DropdownMenu: (h, open) =>
    DropdownMenu(h, {
      props: { open, items: ITEMS },
      onEmit: onMenu,
      items: ITEMS.map(({ value }) => ({ value })),
      button: { label: "Actions" },
    }),
  ContextMenu: (h, open) =>
    ContextMenu(h, {
      label: "View",
      props: { open, items: ITEMS },
      onEmit: onMenu,
      items: ITEMS.map(({ value }) => ({ value })),
      children: h.p("Right-click"),
    }),
  TabMenu: (h) =>
    TabMenu(h, {
      label: "More",
      value: "none",
      options: ITEMS,
      onEmit: { Selected: () => undefined },
    }),
  TopNavMenu: (h) =>
    TopNavMenu(h, {
      label: "People",
      items: ITEMS.map(({ value, label }) => ({
        title: value,
        description: label,
      })),
    }),
  Selector: (h) =>
    Selector(h, { label: "Person", props: { items: ITEMS, value: null } }),
  MultiSelector: (h) =>
    MultiSelector(h, { label: "People", options: ITEMS, props: { value: [] } }),
  ComplexSelector: (h, open) =>
    ComplexSelector(h, {
      label: "Dates",
      triggerLabel: "Last 7 days",
      content: h.div.style({ width: "240px", height: "80px" }),
      props: { open },
      onEmit: onOpen,
    }),
  TransferListSelector: (h) =>
    TransferListSelector(h, {
      label: "Columns",
      options: ITEMS,
      props: { value: [] },
    }),
  Typeahead: (h) =>
    Typeahead(h, { label: "Person", props: { items: ITEMS, value: null } }),
  Tokenizer: (h) =>
    Tokenizer(h, { label: "People", props: { items: ITEMS, value: [] } }),
  Autocomplete: (h) =>
    Autocomplete(h, { label: "Name", props: { items: ITEMS, value: "" } }),
  DateInput: (h) =>
    DateInput(h, { label: "Departure", props: { value: DAY, today: DAY } }),
  DateRangeInput: (h) =>
    DateRangeInput(h, { label: "Sprint", props: { value: null, today: DAY } }),
  "Table's menu": (h) => table(h),
  "Table's cut text": (h) => table(h),
  Chart: (h) =>
    h.div.style({ width: "240px" }).children(
      Chart(h, {
        props: {
          data: [
            { day: "Mon", visitors: 320 },
            { day: "Tuesday afternoon", visitors: 410 },
          ],
          xKey: "day",
          series: [bar("visitors")],
          height: 160,
          tooltip: { placement: "right" },
        },
      }),
    ),
};

const SaveMessage = UiSchema.TaggedEnum({ PressedSave: {} });

const Save = Html.component({
  name: "Save",
  model: Schema.Null,
  message: SaveMessage,
}).make({
  init: () => null,
  update: ($) =>
    $.send(ToastProvider, showToast({ body: "Saved", uniqueID: "save" })),
  view: (h) =>
    h.button
      .attr("type", "button")
      .on("click", SaveMessage.PressedSave())
      .children("Save"),
});

const INSETS = {
  px: { blockStart: 50, blockEnd: 90, inlineStart: 120, inlineEnd: 60 },
  css: {
    blockStart: "calc(2rem + 18px)",
    blockEnd: "var(--bar-height)",
    inlineStart: "20vw",
    inlineEnd: "3.75rem",
  },
};

const provided = (
  h: H,
  blockEnd: number | undefined,
  view: (h: H) => View.Content<AppMessage>,
) => {
  const kind = query.get("inset");
  return kind === "px" || kind === "css"
    ? LayerProvider(h, {
        inset: { ...INSETS[kind], ...(blockEnd !== undefined && { blockEnd }) },
        view: (inner) =>
          query.has("nested")
            ? LayerProvider(inner, { inset: { blockEnd: 150 }, view })
            : view(inner),
      })
    : view(h);
};

export const App = Html.component({
  name: "App",
  model: Schema.Struct({
    open: Schema.Boolean,
    blockEnd: Schema.UndefinedOr(Schema.Number),
  }),
  message: AppMessage,
}).make({
  init: () => ({ open: false, blockEnd: undefined }),
  update: {
    Opened: ($) => $.evolve({ open: true }),
    Closed: ($) => $.evolve({ open: false }),
    Grew: ($) => $.evolve({ blockEnd: () => 200 }),
  },
  view: (h, { open, blockEnd }) =>
    h.main(
      h.button.id("grow").on("click", AppMessage.Grew()).children("Grow"),
      provided(h, blockEnd, (inner) => {
        const port = inner.div
          .id("corner")
          .style({
            [query.get("block") === "start"
              ? "inset-block-start"
              : "inset-block-end"]: query.get("offset") ?? "100px",
            [query.get("inline") === "start"
              ? "inset-inline-start"
              : "inset-inline-end"]:
              query.get("inline") === "start"
                ? "125px"
                : (query.get("end") ?? "65px"),
          })
          .children(PORTS[query.get("port") ?? ""]?.(inner, open));
        const position = query.get("toast");
        return position === "bottomEnd" || position === "topStart"
          ? ToastViewport(inner, {
              position,
              ...(query.has("own") && { inset: { bottom: 7, end: 11 } }),
              view: () => Save(inner, {}),
            })
          : port;
      }),
    ),
});
