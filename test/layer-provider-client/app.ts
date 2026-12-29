import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import { Check as CheckSvg } from "lucide-static";

import { Autocomplete } from "#astryx-effect/Autocomplete.ts";
import { Chart } from "#astryx-effect/Chart.ts";
import { bar } from "#astryx-effect/chartMarks.ts";
import {
  ChatComposer,
  ChatDraft,
  ChatSuggestions,
  emptyDraft,
} from "#astryx-effect/ChatComposer.ts";
import { ComplexSelector } from "#astryx-effect/ComplexSelector.ts";
import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import { DateInput } from "#astryx-effect/DateInput.ts";
import { DateRangeInput } from "#astryx-effect/DateRangeInput.ts";
import { DropdownMenu } from "#astryx-effect/DropdownMenu.ts";
import { svg } from "#astryx-effect/glyph.ts";
import { Heading } from "#astryx-effect/Heading.ts";
import { HoverCard } from "#astryx-effect/HoverCard.ts";
import { InfoTip } from "#astryx-effect/InfoTip.ts";
import { LayerProvider } from "#astryx-effect/LayerProvider.ts";
import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import { Popover } from "#astryx-effect/Popover.ts";
import {
  createPowerSearchConfig,
  PowerSearch,
} from "#astryx-effect/PowerSearch.ts";
import { scoped, scopeReads } from "#astryx-effect/scope.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { SideNavHeading } from "#astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";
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
import { TopNavMegaMenu } from "#astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuItem } from "#astryx-effect/TopNavMegaMenuItem.ts";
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

const POWER_SEARCH = createPowerSearchConfig(
  [
    { key: "customer", type: "string", label: "Customer" },
    { key: "quote", type: "number", label: "Quote" },
  ],
  "Jobs",
);

const CHECK = svg(CheckSvg);

/** What a caller passes that would undo the inset. */
const flush = query.has("flush") ? { collisionPadding: 0 } : {};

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

const ChatMessage = UiSchema.TaggedEnum({
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Queried: { id: Schema.Number },
});

const Chat = Html.component({
  name: "Chat",
  model: Schema.Struct({
    draft: ChatDraft,
    revision: Schema.Number,
    suggestions: Schema.UndefinedOr(ChatSuggestions),
  }),
  message: ChatMessage,
  reads: scopeReads,
}).make({
  init: () => ({ draft: emptyDraft, revision: 0, suggestions: undefined }),
  update: {
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Queried: ($, { id }) =>
      $.evolve({
        suggestions: {
          id,
          items: ITEMS.map(({ value, label }) => ({
            id: value,
            label,
            insertion: value,
          })),
        },
      }),
  },
  view: (own, model) => {
    const h = scoped(own);
    return h.div.style({ width: "280px" }).children(
      ChatComposer(h, {
        label: "Question",
        props: { ...model, triggers: [{ character: "@", label: "People" }] },
        onEmit: {
          Edited: ({ draft, revision }) =>
            ChatMessage.Edited({ draft, revision }),
          Queried: ({ id }) => ChatMessage.Queried({ id }),
          Submitted: () => undefined,
          Stopped: () => undefined,
          AddedFiles: () => undefined,
          RejectedFiles: () => undefined,
          PastedText: () => undefined,
          AcceptedSuggestion: () => undefined,
        },
      }),
    );
  },
});

const PORTS: Record<string, (h: H, open: boolean) => View.Input<AppMessage>> = {
  Popover: (h, open) =>
    Popover(h, {
      label: "Prompts",
      content: h.div.style({ width: "200px", height: "100px" }),
      props: { open, ...flush },
      onEmit: onOpen,
      view: (popover) =>
        popover.trigger({ element: h.button }).children("Open"),
    }),
  HoverCard: (h, open) =>
    HoverCard(h, {
      content: LONG_TEXT,
      props: { open, ...flush },
      onEmit: onOpen,
      view: (card) => card.trigger().attr("href", "#ada").children("Ada"),
    }),
  Tooltip: (h) =>
    Tooltip(h, {
      content: LONG_TEXT,
      props: flush,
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
      props: { open, items: ITEMS, ...flush },
      onEmit: onMenu,
      items: ITEMS.map(({ value }) => ({ value })),
      button: { label: "Actions" },
    }),
  ContextMenu: (h, open) =>
    ContextMenu(h, {
      label: "View",
      props: { open, items: ITEMS, ...flush },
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
    Selector(h, {
      label: "Person",
      props: {
        items: ITEMS,
        value: "ada",
        ...flush,
        ...(query.has("flush") && { alignItemWithTrigger: true }),
      },
    }),
  MultiSelector: (h) =>
    MultiSelector(h, {
      label: "People",
      options: ITEMS,
      props: { value: [], ...flush },
    }),
  ComplexSelector: (h, open) =>
    ComplexSelector(h, {
      label: "Dates",
      triggerLabel: "Last 7 days",
      content: h.div.style({ width: "240px", height: "80px" }),
      props: { open, ...flush },
      onEmit: onOpen,
    }),
  TransferListSelector: (h) =>
    TransferListSelector(h, {
      label: "Columns",
      options: ITEMS,
      props: { value: [] },
    }),
  Typeahead: (h) =>
    Typeahead(h, {
      label: "Person",
      props: { items: ITEMS, value: null, ...flush },
    }),
  Tokenizer: (h) =>
    Tokenizer(h, {
      label: "People",
      props: { items: ITEMS, value: [], ...flush },
    }),
  Autocomplete: (h) =>
    Autocomplete(h, {
      label: "Name",
      props: { items: ITEMS, value: "", ...flush },
    }),
  DateInput: (h) =>
    DateInput(h, {
      label: "Departure",
      props: { value: DAY, today: DAY, ...flush },
    }),
  DateRangeInput: (h) =>
    DateRangeInput(h, { label: "Sprint", props: { value: null, today: DAY } }),
  "Table's menu": (h) => table(h),
  "Table's cut text": (h) => table(h),
  "DropdownMenu's submenu": (h, open) =>
    DropdownMenu(h, {
      props: { open, items: [{ value: "share", label: "Share" }] },
      onEmit: onMenu,
      items: [
        {
          type: "submenu",
          value: "share",
          props: { open: true, items: ITEMS, ...flush },
          onEmit: { ...onMenu, RequestedClose: () => undefined },
          items: ITEMS.map(({ value }) => ({ value })),
        },
      ],
      button: { label: "Actions" },
    }),
  NavHeadingMenu: (h) =>
    SideNavHeading(h, {
      heading: "Acme",
      menu: { items: ITEMS.map(({ label }) => ({ label, href: "#ada" })) },
    }),
  SideNavItem: (h) =>
    SideNavItem(h, {
      label: "People",
      icon: CHECK,
      isNavCollapsed: true,
      children: ITEMS.map(({ label }) =>
        SideNavItem(h, { label, href: "#ada" }),
      ),
    }),
  TopNavMegaMenu: (h) =>
    TopNavMegaMenu(h, {
      label: "People",
      items: (panel) =>
        ITEMS.map(({ value, label }) =>
          TopNavMegaMenuItem(h, {
            title: value,
            description: label,
            href: "#ada",
            panel,
          }),
        ),
    }),
  PowerSearch: (h) =>
    PowerSearch(h, {
      config: POWER_SEARCH.config,
      label: "Jobs",
      props: { filters: [] },
      onEmit: { Changed: () => undefined },
    }),
  ChatComposer: (h) => Chat(h, {}),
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
                ? (query.get("start") ?? "125px")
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
