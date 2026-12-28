import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Avatar } from "astryx-effect/Avatar.ts";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { PowerSearch } from "astryx-effect/PowerSearch.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Section } from "astryx-effect/Section.ts";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import {
  BookmarkPlus as BookmarkPlusSvg,
  Calendar as CalendarSvg,
  CircleX as CircleXSvg,
  Image as ImageSvg,
  Search as SearchSvg,
  UserPlus as UserPlusSvg,
} from "lucide-static";

import {
  advancedSearchToggle,
  FILTER_COUNT,
  filterBar,
  foldedFiltersSheet,
  SearchInput,
  SearchToggle,
} from "./filterBar.ts";
import {
  DetailsTitle,
  jobDetails,
  priorityDot,
  statusBadge,
} from "./jobDetails.ts";
import {
  formatMoney,
  formatScheduled,
  type Job,
  JOBS,
  PRIORITY_LABEL,
} from "./jobs.ts";
import {
  activeViewOf,
  COLUMN_LABEL,
  type ColumnKey,
  type Density,
  GROUP_ORDER,
  groupOf,
  INITIAL_FILTERS,
  INITIAL_SAVED_VIEWS,
  INITIAL_VIEW,
  loadedRows,
  Message,
  Model,
  PAGE_SIZE,
  type PinnedCount,
  quoteFilters,
  resultsOf,
  SEARCH,
} from "./model.ts";
import {
  savedViewForm,
  savedViewsBar,
  SavedViewsButton,
  savedViewsToggle,
} from "./savedViews.ts";
import {
  ColumnButton,
  viewOptionsButton,
  viewOptionsSheet,
} from "./viewOptions.ts";

const BookmarkPlus = svg(BookmarkPlusSvg);
const Image = svg(ImageSvg);
const Search = svg(SearchSvg);

// Astryx's: a narrow window, or a tablet's width with only a finger to point.
const COMPACT =
  "(max-width: 768px), (max-width: 1024px) and (pointer: coarse) and (hover: none)";
const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  focusTarget: { outlineStyle: "none" },
  page: {
    height: "100%",
    backgroundColor: colorVars["--color-background-surface"],
    // Pinned cells cover what scrolls under them in the page's own color.
    "--table-sticky-background": colorVars["--color-background-surface"],
  },
  header: { position: "relative" },
  progress: { position: "absolute", insetBlockStart: 0, insetInline: 0 },
  toolbar: { containerName: "toolbar", containerType: "inline-size" },
  bar: {
    flexGrow: 1,
    minWidth: 0,
    flexBasis: { default: 0, "@container toolbar (max-width: 860px)": "100%" },
    containerName: "filter-row",
    containerType: "inline-size",
  },
  toolbarEnd: { marginInlineStart: "auto" },
  bulk: {
    borderRadius: radiusVars["--radius-element"],
    opacity: { default: 1, "@starting-style": 0 },
    transform: {
      default: "translateY(0)",
      "@starting-style": `translateY(${spacingVars["--spacing-3"]})`,
    },
    transitionProperty: "opacity, transform",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      [REDUCED_MOTION]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  photo: {
    flexShrink: 0,
    width: spacingVars["--spacing-12"],
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-background-muted"],
  },
});

const JobRow = Html.ref("TableFilter.job", "tr");
const PageTitle = Html.ref("TableFilter.title", "h1");

const focus = (ref: Parameters<typeof HtmlCommand.Focus.make>[0]["ref"]) =>
  HtmlCommand.Focus.make({ ref }).pipe(Command.asNoop);

/** Focuses the page's title when `ref` isn't drawn. */
const focusOr = (ref: Parameters<typeof HtmlCommand.Focus.make>[0]["ref"]) =>
  HtmlCommand.Focus.make({ ref }).pipe(
    Command.map(({ found }) => Message.Refocused({ isFound: found })),
  );

// Demo only: replace these sleeps with the requests that fetch the jobs.
const Fetch = Command.make(
  "TableFilter.Fetch",
  { args: {}, mode: "switch" },
  () => Effect.as(Effect.sleep(Duration.millis(450)), Message.FinishedFetch()),
);
const LoadMore = Command.make(
  "TableFilter.LoadMore",
  { args: {}, mode: "switch" },
  () => Effect.as(Effect.sleep(Duration.millis(500)), Message.LoadedMore()),
);

const BULK_ACTIONS: readonly {
  readonly label: string;
  readonly icon: Glyph;
  readonly demo: (ids: string) => string;
}[] = [
  {
    label: "Assign",
    icon: svg(UserPlusSvg),
    demo: (ids) => `Demo: a technician would be assigned to ${ids} here`,
  },
  {
    label: "Reschedule",
    icon: svg(CalendarSvg),
    demo: (ids) => `Demo: ${ids} would be rescheduled here`,
  },
  {
    label: "Cancel",
    icon: svg(CircleXSvg),
    demo: (ids) => `Demo: ${ids} would be canceled here`,
  },
];

const bulkBar = (h: Html.H<Message>, ids: readonly string[]) =>
  Section(
    h,
    {
      variant: "muted",
      paddingInline: 3,
      paddingBlock: 1.5,
      xstyle: styles.bulk,
    },
    HStack(h, {
      gap: 3,
      vAlign: "center",
      wrap: "wrap",
      minHeight: 32,
    }).children(
      HStack(h, {
        gap: 1,
        vAlign: "center",
        xstyle: stackItem({ size: "fill" }),
      }).children(
        BULK_ACTIONS.map(({ label, icon, demo }) =>
          Button(h, {
            label,
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon, size: "sm" }),
            onPress: Message.PressedDemo({
              id: `bulk-${label}`,
              body: demo(ids.join(", ")),
            }),
          }),
        ),
      ),
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Text(h, { type: "body" }).children(
          `${String(ids.length)} ${ids.length === 1 ? "job" : "jobs"} selected`,
        ),
        Text(h, { type: "body", color: "secondary" })
          .attr("aria-hidden", "true")
          .children("•"),
        Button(h, {
          label: "Unselect All",
          variant: "ghost",
          size: "sm",
          onPress: Message.PressedUnselectAll(),
        }),
      ),
    ),
  );

const jobColumns = (
  h: Html.H<Message>,
  density: Density,
): Readonly<
  Record<ColumnKey, Pick<TableColumn<Job, Message>, "width" | "renderCell">>
> => {
  const maxLines = density === "compact" ? 1 : undefined;
  const text = (value: string) =>
    Text(h, { type: "body", maxLines }).children(value);
  return {
    summary: {
      width: proportional(2, { minWidth: 240 }),
      renderCell: ({ summary, id }) =>
        density === "compact"
          ? text(summary)
          : HStack(h, { gap: 3, vAlign: "center" }).children(
              density === "spacious" &&
                AspectRatio(
                  h,
                  {
                    ratio: 4 / 3,
                    fit: "center",
                    xstyle: styles.photo,
                  },
                  Icon(h, { icon: Image, size: "sm", color: "secondary" }),
                ),
              VStack(h).children(
                text(summary),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  id,
                ),
              ),
            ),
    },
    customer: {
      width: proportional(1, { minWidth: 180 }),
      renderCell: ({ customer }) => text(customer),
    },
    technician: {
      width: pixel(200),
      renderCell: ({ id, technician }) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Avatar(h, { key: `avatar-${id}`, name: technician, size: "sm" }),
          text(technician),
        ),
    },
    status: {
      width: pixel(150),
      renderCell: ({ status }) => statusBadge(h, status),
    },
    priority: {
      width: pixel(120),
      renderCell: ({ priority }) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          h.span.attr("aria-hidden", "true").children(priorityDot(h, priority)),
          text(PRIORITY_LABEL[priority]),
        ),
    },
    scheduledAt: {
      width: pixel(160),
      renderCell: ({ scheduledAt }) => text(formatScheduled(scheduledAt)),
    },
    quoted: {
      width: pixel(110),
      renderCell: ({ quoted }) => text(formatMoney(quoted)),
    },
    equipment: {
      width: proportional(1, { minWidth: 200 }),
      renderCell: ({ equipment }) => text(equipment),
    },
    address: {
      width: proportional(1, { minWidth: 200 }),
      renderCell: ({ address }) => text(address),
    },
  };
};

const PINNED: Readonly<Record<PinnedCount, number>> = {
  none: 0,
  one: 1,
  two: 2,
};

const jobTable = (
  h: Html.H<Message>,
  model: Model,
  results: readonly Job[],
) => {
  const { view, isCompact } = model;
  const rows = loadedRows(results, model);
  const cells = jobColumns(h, view.density);
  const { columns, grouping } = view;
  const start = isCompact ? 0 : PINNED[view.pinnedStart];
  const end = isCompact ? 0 : PINNED[view.pinnedEnd];
  return Table(h, {
    key: "jobs",
    "aria-label": "Service jobs",
    data: rows,
    columns: columns.map((key) => ({
      ...cells[key],
      key,
      header: COLUMN_LABEL[key],
      align: key === "quoted" ? "end" : "start",
      sortable: key !== "equipment" && key !== "address",
    })),
    idKey: "id",
    density: view.density,
    dividers: "rows",
    hasHover: true,
    textOverflow: "wrap",
    verticalAlign: "top",
    rowCount: results.length,
    getRowRef: ({ id }) => JobRow.at(id),
    sortable: {
      sort: model.sort,
      isMultiSortEnabled: true,
      onSortChange: (sort) => Message.Sorted({ sort }),
    },
    selection: {
      selectedKeys: model.selectedIds,
      getRowLabel: ({ id, summary }) => `${id} ${summary}`,
      hasRowHighlight: false,
      width: 48,
      onSelectionChange: (ids) => Message.Selected({ ids }),
    },
    stickyColumns: {
      startKeys: columns.slice(0, start),
      endKeys: end === 0 ? [] : columns.slice(-end),
    },
    groupedRows:
      grouping === "none"
        ? undefined
        : {
            groupBy: (job) => groupOf(job, grouping),
            groupOrder: GROUP_ORDER[grouping],
            collapsedGroups: model.collapsedGroups,
            onCollapsedGroupsChange: (groups) =>
              Message.ToggledGroups({ groups }),
          },
    rowPress: {
      onRowPress: ({ id }) => Message.OpenedJob({ id }),
      currentKey: model.areDetailsOpen ? model.detailsId : null,
    },
    infiniteScroll: {
      hasMore: rows.length < results.length,
      isLoading: model.isLoadingMore,
      onLoadMore: Message.RequestedMore(),
    },
  });
};

export const TableFilter = Html.component({
  name: "TableFilter",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    isCompact: false,
    filters: INITIAL_FILTERS,
    query: "",
    bar: "filters",
    layer: null,
    quoteDraft: null,
    foldedFilters: [],
    view: INITIAL_VIEW,
    viewSection: "columns",
    sort: [{ sortKey: "priority", direction: "ascending" }],
    collapsedGroups: [],
    savedViews: INITIAL_SAVED_VIEWS,
    activeViewId: null,
    isViewFormOpen: false,
    viewForm: { kind: "create", name: "" },
    createdViews: 0,
    selectedIds: [],
    detailsId: null,
    areDetailsOpen: false,
    detailsWidth: 380,
    isFetching: false,
    loadedCount: PAGE_SIZE,
    isLoadingMore: false,
  }),
  update: ($, message) => {
    const { model } = $;
    const fromTheTop = { loadedCount: PAGE_SIZE, isLoadingMore: false };
    const fetch = (part: Partial<Model>) =>
      $.evolve({ ...fromTheTop, isFetching: true, ...part }).run(
        Fetch.make({}),
      );
    const filter = (filters: Model["filters"]) =>
      fetch({ filters, quoteDraft: null, activeViewId: null });
    const changeView = (view: Model["view"]) =>
      $.evolve({
        ...(view.grouping === model.view.grouping
          ? {}
          : { ...fromTheTop, collapsedGroups: [] }),
        view,
        activeViewId: null,
      });
    return Message.match(message, {
      ChangedSurface: ({ isCompact }) => {
        const changed = $.evolve({ isCompact });
        return model.areDetailsOpen && model.isCompact && !isCompact
          ? changed.run(focus(DetailsTitle.at("panel")))
          : changed;
      },
      Searched: ({ query }) => fetch({ query }),
      FilteredField: ({ field, filter: next }) =>
        filter([
          ...model.filters.filter((held) => held.field !== field),
          ...(next === null ? [] : [next]),
        ]),
      Filtered: ({ filters }) => filter(filters),
      MovedQuote: ({ range }) => $.evolve({ quoteDraft: range }),
      CommittedQuote: ({ range }) =>
        filter([
          ...model.filters.filter(({ field }) => field !== "quoted"),
          ...quoteFilters(range),
        ]),
      PressedClearAll: () =>
        fetch({
          filters: [],
          query: "",
          quoteDraft: null,
          activeViewId: null,
        }).run(focusOr(SearchInput)),
      FoldedFilters: ({ values }) =>
        $.evolve({
          foldedFilters: values,
          layer: (layer) =>
            values.length === 0 &&
            (layer === "folded" || layer === "foldedQuote")
              ? null
              : layer,
        }),
      ToggledSearch: ({ isOn }) =>
        $.evolve({
          bar: isOn ? "search" : "filters",
          layer: null,
          barLimit: undefined,
        }).run(focus(SearchToggle)),
      ShowedBar: ({ bar }) =>
        $.evolve({ bar, layer: null, barLimit: undefined }),
      OpenedLayer: ({ layer }) =>
        $.evolve({
          layer,
          barLimit: (limit) =>
            layer === "folded" && limit === undefined
              ? FILTER_COUNT - model.foldedFilters.length
              : limit,
        }),
      SettledFolded: () => $.evolve({ barLimit: undefined }),
      PickedSection: ({ section }) => $.evolve({ viewSection: section }),
      ChangedView: ({ view }) => changeView(view),
      ToggledColumn: ({ column }) => {
        const { columns } = model.view;
        return changeView({
          ...model.view,
          columns: columns.includes(column)
            ? columns.filter((key) => key !== column)
            : [...columns, column],
        }).run(focus(ColumnButton.at(column)));
      },
      AppliedView: ({ id }) => {
        const saved = model.savedViews.find((view) => view.id === id);
        return saved === undefined
          ? filter([])
          : fetch({
              filters: saved.filters,
              view: saved.view,
              activeViewId: saved.id,
              collapsedGroups: [],
              quoteDraft: null,
            });
      },
      OpenedViewForm: ({ kind }) =>
        $.evolve({
          isViewFormOpen: true,
          viewForm: {
            kind,
            name:
              kind === "edit"
                ? Option.match(activeViewOf(model), {
                    onNone: () => "",
                    onSome: ({ name }) => name,
                  })
                : "",
          },
        }),
      NamedView: ({ name }) =>
        $.evolve({ viewForm: (form) => ({ ...form, name }) }),
      ClosedViewForm: () => $.evolve({ isViewFormOpen: false }),
      SubmittedViewForm: () => {
        const { viewForm, activeViewId, filters, view } = model;
        const name = viewForm.name.trim();
        if (name === "") return model;
        if (viewForm.kind === "edit")
          return $.evolve({
            isViewFormOpen: false,
            savedViews: (views) =>
              views.map((saved) =>
                saved.id === activeViewId ? { ...saved, name } : saved,
              ),
          });
        const id = `created-${String(model.createdViews + 1)}`;
        return $.evolve({
          isViewFormOpen: false,
          createdViews: (count) => count + 1,
          savedViews: (views) => [...views, { id, name, filters, view }],
          activeViewId: id,
        });
      },
      PressedDeleteView: () =>
        $.evolve({
          isViewFormOpen: false,
          activeViewId: null,
          savedViews: (views) =>
            views.filter(({ id }) => id !== model.activeViewId),
        }).run(focus(SavedViewsButton)),
      Sorted: ({ sort }) => $.evolve({ ...fromTheTop, sort }),
      ToggledGroups: ({ groups }) => $.evolve({ collapsedGroups: groups }),
      Selected: ({ ids }) =>
        $.evolve({ selectedIds: ids, layer: null, barLimit: undefined }),
      PressedUnselectAll: () =>
        $.evolve({ selectedIds: [] }).run(focus(SavedViewsButton)),
      OpenedJob: ({ id }) => $.evolve({ detailsId: id, areDetailsOpen: true }),
      PickedVisit: ({ id }) =>
        $.evolve({ detailsId: id }).run(
          focus(DetailsTitle.at(model.isCompact ? "sheet" : "panel")),
        ),
      ClosedJob: () => {
        const closed = $.evolve({ areDetailsOpen: false });
        // A sheet gives the focus back itself.
        return model.isCompact || model.detailsId === null
          ? closed
          : closed.run(focusOr(JobRow.at(model.detailsId)));
      },
      Refocused: ({ isFound }) =>
        isFound ? model : $.evolve({}).run(focus(PageTitle)),
      ResizedDetails: ({ size }) => $.evolve({ detailsWidth: size }),
      RequestedMore: () =>
        model.isLoadingMore
          ? model
          : $.evolve({ isLoadingMore: true }).run(LoadMore.make({})),
      FinishedFetch: () => $.evolve({ isFetching: false }),
      LoadedMore: () =>
        model.isLoadingMore
          ? $.evolve({
              isLoadingMore: false,
              loadedCount:
                loadedRows(resultsOf(model), model).length + PAGE_SIZE,
            })
          : model,
      PressedDemo: ({ body, id }) =>
        $.evolve({}).send(ToastProvider, showToast({ body, uniqueID: id })),
    });
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(COMPACT, (isCompact) =>
      Message.ChangedSurface({ isCompact }),
    ),
  ],
  view: (h, model) => {
    const { bar, selectedIds, isCompact, areDetailsOpen } = model;
    const results = resultsOf(model);
    const job = JOBS.find(({ id }) => id === model.detailsId);
    const resizable = { size: model.detailsWidth, minSize: 320, maxSize: 560 };

    const activeBar = () => {
      switch (bar) {
        case "search": {
          return PowerSearch(h, {
            key: "advanced",
            config: SEARCH,
            label: "Search jobs",
            placeholder: 'Try "quote > 1000" or "status is Overdue"',
            resultCount: results.length,
            props: { filters: model.filters },
            onEmit: {
              Changed: ({ filters }) => Message.Filtered({ filters }),
            },
          });
        }
        case "views": {
          return savedViewsBar(h, model);
        }
        case "filters": {
          return filterBar(h, model, results.length);
        }
      }
    };

    const toolbar = HStack(h, {
      gap: 3,
      vAlign: "center",
      wrap: "wrap",
    }).children(
      h.div
        .class(stylex.props(styles.bar).className ?? "")
        .children(activeBar()),
      HStack(h, {
        gap: 3,
        vAlign: "center",
        xstyle: styles.toolbarEnd,
      }).children(
        bar === "search" && advancedSearchToggle(h, true),
        bar !== "views" && viewOptionsButton(h, model),
        bar !== "views" &&
          Tooltip(h, {
            key: "create-view",
            content: "Create saved view",
            view: ({ trigger }) =>
              IconButton(h, {
                label: "Create saved view",
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: BookmarkPlus, size: "sm" }),
                tooltip: trigger,
                onPress: Message.OpenedViewForm({ kind: "create" }),
              }),
          }),
        savedViewsToggle(h, bar === "views"),
      ),
    );

    const header = LayoutHeader(
      h,
      { hasDivider: true, padding: 0, label: "Job filters and table actions" },
      h.div.class(stylex.props(styles.header).className ?? "").children(
        model.isFetching &&
          ProgressBar(h, {
            key: "fetching",
            label: "Loading jobs",
            isLabelHidden: true,
            xstyle: styles.progress,
            props: { value: null },
          }),
        Section(
          h,
          { variant: "transparent", padding: 4, xstyle: styles.toolbar },
          VStack(h, { gap: 4 }).children(
            HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
              VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                Heading(h, { level: 1, xstyle: styles.focusTarget })
                  .ref(PageTitle)
                  .attr("tabindex", "-1")
                  .children("Service jobs"),
              ),
              Button(h, {
                label: "New job",
                variant: "primary",
                onPress: Message.PressedDemo({
                  id: "new-job",
                  body: "Demo: a new job form would open here",
                }),
              }),
            ),
            selectedIds.length > 0 ? bulkBar(h, selectedIds) : toolbar,
          ),
        ),
      ),
    );

    const content = LayoutContent(h, {
      role: "main",
      padding: 4,
      label: "Service jobs",
    }).children(
      results.length === 0
        ? EmptyState(h, {
            icon: Icon(h, { icon: Search, size: "lg" }),
            title: "No jobs match these filters",
            description:
              "Try clearing a filter, or switch to advanced search to build a broader query.",
            actions: [
              Button(h, {
                label: "Clear all",
                onPress: Message.PressedClearAll(),
              }).key("clear"),
              Button(h, {
                label: "Advanced search",
                variant: "secondary",
                onPress: Message.ShowedBar({ bar: "search" }),
              }).key("search"),
            ],
          })
        : [
            jobTable(h, model, results),
            results.length > PAGE_SIZE &&
              loadedRows(results, model).length === results.length &&
              VStack(h, { minHeight: 56, vAlign: "center", hAlign: "center" })
                .key("all-loaded")
                .children(
                  Text(h, { type: "supporting", color: "secondary" }).children(
                    `All ${String(results.length)} jobs loaded`,
                  ),
                ),
          ],
    );

    const page = Layout(h, {
      height: "fill",
      padding: 0,
      header,
      content,
      end: !isCompact &&
        areDetailsOpen &&
        job !== undefined && [
          ResizeHandle(h, {
            key: "details-handle",
            resizable,
            isReversed: true,
            isAlwaysVisible: false,
            label: "Resize job details",
            onEmit: {
              Resized: ({ size }) => Message.ResizedDetails({ size }),
              Committed: () => undefined,
              Toggled: () => undefined,
            },
          }),
          LayoutPanel(h, {
            hasDivider: true,
            resizable,
            padding: 0,
            role: "complementary",
            label: "Job details",
          }).children(jobDetails(h, job, { isSheet: false })),
        ],
    });

    return h.div.class(stylex.props(styles.page).className ?? "").children(
      page,
      foldedFiltersSheet(h, model),
      viewOptionsSheet(h, model),
      BottomSheet(
        h,
        {
          key: "details-sheet",
          label: "Job details",
          height: "tall",
          padding: 0,
          props: { open: isCompact && areDetailsOpen },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => Message.ClosedJob(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        () =>
          job === undefined ? VStack(h) : jobDetails(h, job, { isSheet: true }),
      ),
      savedViewForm(h, model),
    );
  },
});
