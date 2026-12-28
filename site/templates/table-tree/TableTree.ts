import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import type { BreadcrumbItemProps } from "astryx-effect/BreadcrumbItem.ts";
import { Breadcrumbs } from "astryx-effect/Breadcrumbs.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutPanel } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { Section } from "astryx-effect/Section.ts";
import {
  pixel,
  proportional,
  sortTableTree,
  Table,
} from "astryx-effect/Table.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Token } from "astryx-effect/Token.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import {
  BookOpen as BookOpenSvg,
  ChartColumn as ChartColumnSvg,
  Code as CodeSvg,
  Eye as EyeSvg,
  File as FileSvg,
  Folder as FolderSvg,
  GitBranch as GitBranchSvg,
  GitFork as GitForkSvg,
  Scale as ScaleSvg,
  Search as SearchSvg,
  ShieldCheck as ShieldCheckSvg,
  Star as StarSvg,
  Tag as TagSvg,
} from "lucide-static";

import {
  commitAge,
  countMatches,
  daysAgo,
  ENTRIES,
  folderIds,
  readmeOf,
  type RepoEntry,
  ROOT_NAME,
  searchEntries,
} from "./repository.ts";

const BookOpen = svg(BookOpenSvg);
const ChartColumn = svg(ChartColumnSvg);
const Code = svg(CodeSvg);
const Eye = svg(EyeSvg);
const File = svg(FileSvg);
const Folder = svg(FolderSvg.replace('fill="none"', 'fill="currentColor"'));
const GitBranch = svg(GitBranchSvg);
const GitFork = svg(GitForkSvg);
const Scale = svg(ScaleSvg);
const Search = svg(SearchSvg);
const ShieldCheck = svg(ShieldCheckSvg);
const Star = svg(StarSvg);
const Tag = svg(TagSvg);

const TOPICS = [
  "canvas",
  "vector-graphics",
  "typescript",
  "editor",
  "svg",
  "2d-graphics",
  "wasm",
];

const ABOUT_LINKS: readonly {
  readonly label: string;
  readonly icon: Glyph;
}[] = [
  { label: "Readme", icon: BookOpen },
  { label: "MIT license", icon: Scale },
  { label: "Code of conduct", icon: ShieldCheck },
  { label: "Security policy", icon: ShieldCheck },
  { label: "Activity", icon: ChartColumn },
];

const REPO_STATS: readonly {
  readonly label: string;
  readonly value: string;
  readonly icon: Glyph;
  readonly action: string;
  readonly demo: string;
}[] = [
  {
    label: "stars",
    value: "12.6k",
    icon: Star,
    action: "Star",
    demo: "Demo: the repository would be starred here",
  },
  {
    label: "watching",
    value: "97",
    icon: Eye,
    action: "Watch",
    demo: "Demo: you would watch the repository here",
  },
  {
    label: "forks",
    value: "1.3k",
    icon: GitFork,
    action: "Fork",
    demo: "Demo: a fork would be created here",
  },
];

const REF_COUNTS: readonly { readonly label: string; readonly icon: Glyph }[] =
  [
    { label: "171 Branches", icon: GitBranch },
    { label: "56 Tags", icon: Tag },
  ];

const CONTRIBUTORS = [
  "Ada Okafor",
  "Bo Lindqvist",
  "Cass Moreau",
  "Dev Raman",
  "Elif Aydın",
  "Finn Ashworth",
  "Gia Petrova",
  "Hana Sato",
  "Ines Duarte",
  "Jo Mbeki",
  "Kit Nakamura",
  "Lena Voss",
];

const ReadmeTab = Schema.Literals(["readme", "conduct", "license", "security"]);
const ReadmeTabs = makeTabList({ value: ReadmeTab });

const README_TABS = [
  { value: "readme", label: "Readme" },
  { value: "conduct", label: "Code of conduct" },
  { value: "license", label: "MIT license" },
  { value: "security", label: "Security" },
] as const;

const TAB_TEXT = {
  conduct: "The Contributor Covenant, version 2.1, applies to this project.",
  license: "MIT. Do what you like, keep the notice, expect no warranty.",
  security: "Report vulnerabilities privately through a security advisory.",
};

const styles = stylex.create({
  header: { paddingInline: spacingVars["--spacing-1"] },
  selectedRow: {
    boxShadow: `inset 0 0 0 100vmax ${colorVars["--color-background-blue"]}`,
  },
  readmeTabs: { paddingInline: spacingVars["--spacing-1"] },
});

const NARROW = 720;

const Menu = Schema.Literals(["branch", "file", "folders"]);

const SortState = Schema.Array(
  Schema.Struct({
    sortKey: Schema.String,
    direction: Schema.Literals(["ascending", "descending"]),
  }),
);

const TableTreeMessage = UiSchema.TaggedEnum({
  ChangedHeader: { isNarrow: Schema.Boolean },
  ChangedSidebar: { isInline: Schema.Boolean },
  Resized: { width: Schema.Number },
  Searched: { query: Schema.String },
  PressedSearch: {},
  LeftSearch: {},
  PressedClear: {},
  ToggledFolders: { ids: Schema.Array(Schema.String) },
  SelectedFolder: { id: Schema.NullOr(Schema.String) },
  PickedCrumb: { id: Schema.NullOr(Schema.String) },
  Sorted: { sort: SortState },
  ResizedColumns: { widths: Schema.Record(Schema.String, Schema.Number) },
  ToggledMenu: { menu: Schema.NullOr(Menu) },
  SelectedTab: { tab: ReadmeTab },
  PressedDemo: { body: Schema.String, id: Schema.String },
});
type Message = typeof TableTreeMessage.Type;

const SearchInput = Html.ref("TableTree.search", "input");

const CurrentCrumb = Html.ref("TableTree.crumb", "span");

const focusSearch = HtmlCommand.Focus.make({ ref: SearchInput }).pipe(
  Command.asNoop,
);

const demo = (body: string, id: string) =>
  TableTreeMessage.PressedDemo({ body: `Demo: ${body} would open here`, id });

const iconLink = (h: Html.H<Message>, icon: Glyph, label: string) =>
  HStack(h, { gap: 2, vAlign: "center" }).children(
    Icon(h, { icon, size: "sm", color: "secondary" }),
    Link(h, { href: "#" }, label),
  );

const aboutHeading = (h: Html.H<Message>, text: string) =>
  Heading(h, { level: 3, accessibilityLevel: 2 }).children(text);

const aboutPanel = (h: Html.H<Message>) =>
  VStack(h, { gap: 6 }).children(
    VStack(h, { gap: 3 }).children(
      aboutHeading(h, "About"),
      Text(h, { color: "secondary" }).children(
        "A small, embeddable vector canvas. Draw shapes, group them, and serialise the result to JSON that round-trips without loss.",
      ),
      Link(h, { href: "#", isExternalLink: true }, "canvas-editor.dev"),
      HStack(h, { gap: 1, wrap: "wrap" }).children(
        TOPICS.map((topic) =>
          Token(h, {
            size: "sm",
            label: topic,
            onPress: demo(`repositories tagged ${topic}`, `topic-${topic}`),
          }),
        ),
      ),
      VStack(h, { gap: 2 }).children(
        ABOUT_LINKS.map(({ icon, label }) => iconLink(h, icon, label)),
      ),
      VStack(h, { gap: 2 }).children(
        REPO_STATS.map(({ icon, value, label }) =>
          iconLink(h, icon, `${value} ${label}`),
        ),
      ),
    ),
    Divider(h),
    VStack(h, { gap: 3 }).children(
      aboutHeading(h, "Releases"),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Icon(h, { icon: Tag, size: "sm", color: "success" }),
        Text(h, { weight: "bold" }).children("v2.4.0"),
        Badge(h, { label: "Latest", variant: "success" }),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `${commitAge(daysAgo(11))} · 36 releases`,
      ),
    ),
    Divider(h),
    VStack(h, { gap: 3 }).children(
      aboutHeading(h, "Contributors"),
      HStack(h, { gap: 1, wrap: "wrap" }).children(
        CONTRIBUTORS.map((name) =>
          Avatar(h, { key: `contributor-${name}`, name, size: 32 }),
        ),
      ),
      Link(h, { href: "#" }, "+ 61 contributors"),
    ),
  );

interface MenuAction {
  readonly value: string;
  readonly label: string;
}

const actionMenu = (
  h: Html.H<Message>,
  options: {
    readonly menu: typeof Menu.Type;
    readonly isOpen: boolean;
    readonly label: string;
    readonly icon?: Glyph;
    readonly actions: readonly MenuAction[];
    readonly dividerBefore?: string;
    readonly onPick: (action: MenuAction) => Message;
  },
) =>
  DropdownMenu(h, {
    key: options.menu,
    props: { open: options.isOpen, items: options.actions },
    onEmit: {
      RequestedOpen: () => TableTreeMessage.ToggledMenu({ menu: options.menu }),
      RequestedClose: () => TableTreeMessage.ToggledMenu({ menu: null }),
      Picked: ({ value }) => {
        const action = options.actions.find((item) => item.value === value);
        return action === undefined ? undefined : options.onPick(action);
      },
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    items: options.actions.flatMap(({ value }) =>
      value === options.dividerBefore
        ? [{ type: "divider" as const }, { value }]
        : [{ value }],
    ),
    button: {
      label: options.label,
      size: "sm",
      icon:
        options.icon === undefined
          ? undefined
          : Icon(h, { icon: options.icon, size: "sm" }),
    },
    hasChevron: true,
  });

const comparators = {
  name: (a: RepoEntry, b: RepoEntry) =>
    Number(b.kind === "folder") - Number(a.kind === "folder") ||
    a.name.localeCompare(b.name, "en"),
  message: (a: RepoEntry, b: RepoEntry) =>
    a.commitMessage.localeCompare(b.commitMessage, "en"),
  committed: (a: RepoEntry, b: RepoEntry) => a.committedAt - b.committedAt,
};

export const TableTree = Html.component({
  name: "TableTree",
  model: Schema.Struct({
    isHeaderNarrow: Schema.Boolean,
    isSidebarInline: Schema.Boolean,
    width: Schema.NullOr(Schema.Number),
    query: Schema.String,
    isSearchOpen: Schema.Boolean,
    expandedIds: Schema.Array(Schema.String),
    folderId: Schema.NullOr(Schema.String),
    sort: SortState,
    columnWidths: Schema.Record(Schema.String, Schema.Number),
    openMenu: Schema.NullOr(Menu),
    tab: ReadmeTab,
  }),
  message: TableTreeMessage,
}).make({
  init: () => ({
    isHeaderNarrow: false,
    isSidebarInline: true,
    width: null,
    query: "",
    isSearchOpen: false,
    expandedIds: ["src"],
    folderId: null,
    sort: [],
    columnWidths: {},
    openMenu: null,
    tab: "readme",
  }),
  update: {
    ChangedHeader: ($, { isNarrow }) =>
      $.evolve({ isHeaderNarrow: () => isNarrow }),
    ChangedSidebar: ($, { isInline }) =>
      $.evolve({ isSidebarInline: () => isInline }),
    Resized: ($, { width }) => $.evolve({ width: () => width }),
    Searched: ($, { query }) => $.evolve({ query: () => query }),
    PressedSearch: ($) =>
      $.evolve({ isSearchOpen: () => true }).run(focusSearch),
    LeftSearch: ($) =>
      $.model.query === "" ? $.evolve({ isSearchOpen: () => false }) : $.model,
    PressedClear: ($) => $.evolve({ query: () => "" }).run(focusSearch),
    ToggledFolders: ($, { ids }) =>
      $.model.query.trim() === ""
        ? $.evolve({ expandedIds: () => ids })
        : $.model,
    SelectedFolder: ($, { id }) =>
      $.evolve({
        folderId: () => id,
        tab: () => "readme" as const,
        expandedIds: (ids) =>
          id === null || ids.includes(id) ? ids : [...ids, id],
      }),
    // The pressed crumb becomes the current one, which is not a button.
    PickedCrumb: ($, { id }) =>
      $.evolve({
        folderId: () => id,
        tab: () => "readme" as const,
        openMenu: () => null,
      }).run(
        HtmlCommand.Focus.make({ ref: CurrentCrumb }).pipe(Command.asNoop),
      ),
    Sorted: ($, { sort }) => $.evolve({ sort: () => sort }),
    ResizedColumns: ($, { widths }) =>
      $.evolve({ columnWidths: (all) => ({ ...all, ...widths }) }),
    ToggledMenu: ($, { menu }) => $.evolve({ openMenu: () => menu }),
    SelectedTab: ($, { tab }) => $.evolve({ tab: () => tab }),
    PressedDemo: ($, { body, id }) =>
      $.evolve({ openMenu: () => null }).send(
        ToastProvider,
        showToast({ body, uniqueID: id }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(
      `(max-width: ${String(NARROW)}px)`,
      (isNarrow) => TableTreeMessage.ChangedHeader({ isNarrow }),
    ),
    HtmlSubscription.onMediaQuery("(min-width: 1024px)", (isInline) =>
      TableTreeMessage.ChangedSidebar({ isInline }),
    ),
  ],
  view: (h, model) => {
    const { folderId, query, openMenu, isSidebarInline } = model;
    const isNarrow = model.width !== null && model.width <= NARROW;
    const needle = query.trim().toLowerCase();
    const isSearching = needle !== "";
    const entries = isSearching ? searchEntries(needle) : ENTRIES;
    const matchCount = isSearching ? countMatches(ENTRIES, needle) : 0;

    const segments = folderId === null ? [] : folderId.split("/");
    const crumbs = [
      { label: ROOT_NAME, id: null },
      ...segments.map((label, index) => ({
        label,
        id: segments.slice(0, index + 1).join("/"),
      })),
    ];
    const folded = crumbs.length > 3 ? crumbs.slice(1, -2) : [];
    const foldedMenu: BreadcrumbItemProps<Message> = {
      children: "…",
      element: h.button.attr("aria-label", "Folders above"),
      menu: {
        key: "folders",
        props: {
          open: openMenu === "folders",
          items: folded.map(({ label, id }) => ({ value: id ?? "", label })),
        },
        onEmit: {
          RequestedOpen: () =>
            TableTreeMessage.ToggledMenu({ menu: "folders" }),
          RequestedClose: () => TableTreeMessage.ToggledMenu({ menu: null }),
          Picked: ({ value }) => TableTreeMessage.PickedCrumb({ id: value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
      },
    };
    const trail = crumbs.map(
      ({ label, id }, index): BreadcrumbItemProps<Message> =>
        index === crumbs.length - 1
          ? {
              children: h.span
                .ref(CurrentCrumb)
                .attr("tabindex", "-1")
                .children(label),
              isCurrent: true,
            }
          : {
              children: label,
              onPress: TableTreeMessage.PickedCrumb({ id }),
            },
    );
    const readme = readmeOf(folderId);
    const tab = folderId === null ? model.tab : "readme";

    const branchBar = HStack(h, {
      gap: 2,
      vAlign: "center",
      wrap: "wrap",
    }).children(
      actionMenu(h, {
        menu: "branch",
        isOpen: openMenu === "branch",
        label: "main",
        icon: GitBranch,
        actions: [
          { value: "main", label: "main" },
          { value: "next", label: "next" },
          { value: "all", label: "View all branches" },
        ],
        dividerBefore: "all",
        onPick: ({ value, label }) =>
          value === "all"
            ? demo("the branch list", "view-all-branches")
            : TableTreeMessage.PressedDemo({
                body: `Demo: switching to ${label} would happen here`,
                id: value,
              }),
      }),
      HStack(h, { gap: 1, vAlign: "center" }).children(
        REF_COUNTS.map(({ label, icon }) => {
          const onPress = demo(`the list of ${label.toLowerCase()}`, label);
          return isNarrow
            ? IconButton(h, {
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon, size: "sm" }),
                label,
                onPress,
              })
            : Button(h, { variant: "ghost", size: "sm", label, onPress });
        }),
      ),
      HStack(h, {
        gap: 2,
        hAlign: "end",
        vAlign: "center",
        xstyle: stackItem({ size: "fill" }),
      }).children(
        h.div
          .attr("role", "status")
          .children(
            isSearching &&
              Text(h, { type: "supporting", color: "secondary" }).children(
                `${String(matchCount)} ${matchCount === 1 ? "result" : "results"}`,
              ),
          ),
        isNarrow && !model.isSearchOpen && query === ""
          ? IconButton(h, {
              variant: "ghost",
              size: "sm",
              icon: Icon(h, { icon: Search, size: "sm" }),
              label: "Go to file",
              onPress: TableTreeMessage.PressedSearch(),
            })
          : TextInput(h, {
              key: "search",
              label: "Go to file",
              isLabelHidden: true,
              placeholder: "Go to file",
              size: "sm",
              startIcon: Search,
              hasClear: true,
              props: { value: query },
              onUpdate: ({ value }) =>
                TableTreeMessage.Searched({ query: value }),
              element: h.input
                .ref(SearchInput)
                .on("blur", TableTreeMessage.LeftSearch()),
            }),
        actionMenu(h, {
          menu: "file",
          isOpen: openMenu === "file",
          label: "Add file",
          actions: [
            { value: "create-new-file", label: "Create new file" },
            { value: "upload-files", label: "Upload files" },
          ],
          onPick: ({ value }) =>
            demo(
              value === "upload-files" ? "the file upload" : "a new file",
              value,
            ),
        }),
        Button(h, {
          label: "Code",
          variant: "primary",
          size: "sm",
          icon: Icon(h, { icon: Code, size: "sm" }),
          onPress: demo("clone and download options", "code"),
        }),
      ),
    );

    const files = Card(h, { padding: 0 }).children(
      Table(h, {
        "aria-label": "Files",
        data: sortTableTree(entries, model.sort, { comparators }),
        idKey: "id",
        density: "compact",
        dividers: "none",
        isStriped: true,
        textOverflow: "truncate",
        sortable: {
          sort: model.sort,
          onSortChange: (sort) => TableTreeMessage.Sorted({ sort }),
        },
        columnResize: {
          columnWidths: model.columnWidths,
          onColumnResizeEnd: (widths) =>
            TableTreeMessage.ResizedColumns({ widths }),
        },
        tree: {
          expandedKeys: isSearching ? folderIds(entries) : model.expandedIds,
          onExpandedKeysChange: (ids) =>
            TableTreeMessage.ToggledFolders({ ids }),
          getRowLabel: ({ name }) => name,
          hasExpandAllControl: true,
        },
        rowPress: {
          onRowPress: ({ id }) => TableTreeMessage.SelectedFolder({ id }),
          getIsItemPressable: ({ kind }) => kind === "folder",
          currentKey: folderId,
        },
        getRowXstyle: (_, { isCurrent }) =>
          isCurrent ? styles.selectedRow : undefined,
        columns: [
          {
            key: "name",
            header: "Name",
            width: proportional(2, { minWidth: 240 }),
            sortable: true,
            renderCell: ({ id, name, kind }) => {
              const isFolder = kind === "folder";
              const link = Link(h, { href: "#" }, name);
              return HStack(h, { gap: 2, vAlign: "center" }).children(
                Icon(h, {
                  icon: isFolder ? Folder : File,
                  size: "sm",
                  color: isFolder ? "accent" : "secondary",
                }),
                isFolder
                  ? link.on("click", TableTreeMessage.SelectedFolder({ id }), {
                      preventDefault: true,
                    })
                  : link,
              );
            },
          },
          {
            key: "message",
            header: "Last commit message",
            width: proportional(3, { minWidth: 200 }),
            sortable: true,
            renderCell: ({ commitMessage }) =>
              Text(h, { color: "secondary" }).children(commitMessage),
          },
          {
            key: "committed",
            header: "Last commit date",
            width: pixel(160),
            align: "end",
            sortable: true,
            renderCell: ({ committedAt }) =>
              Text(h, { color: "secondary" }).children(commitAge(committedAt)),
          },
        ],
      }),
    );

    const readmePanel = (source: string) =>
      Card(h, { padding: 0 }).children(
        Section(
          h,
          { variant: "transparent", padding: 0, paddingBlockStart: 1 },
          ReadmeTabs(
            h,
            {
              "aria-label": "Repository documents",
              size: "sm",
              hasDivider: true,
              xstyle: styles.readmeTabs,
              props: { value: tab },
              onEmit: {
                Selected: ({ value }) =>
                  TableTreeMessage.SelectedTab({ tab: value }),
              },
            },
            folderId === null ? README_TABS : README_TABS.slice(0, 1),
          ),
        ),
        Section(
          h,
          { variant: "transparent", padding: 6 },
          tab === "readme"
            ? Markdown(h, {
                key: "readme",
                headingLevelStart: 2,
                contentAlign: "center",
                children: source,
              })
            : Text(h, { color: "secondary" }).children(TAB_TEXT[tab]),
        )
          .attr("role", "tabpanel")
          .attr(
            "aria-label",
            README_TABS.find(({ value }) => value === tab)?.label,
          ),
      );

    return Layout(h, {
      height: "auto",
      contentWidth: 1440,
      header: Toolbar(h, {
        key: "header",
        label: "Repository",
        size: "sm",
        dividers: ["bottom"],
        xstyle: styles.header,
        props: { items: REPO_STATS.map(({ label }) => ({ value: label })) },
        startContent: () =>
          HStack(h, { gap: 2, vAlign: "center" }).children(
            VisuallyHidden(h).children(
              Heading(h, { level: 1 }).children(ROOT_NAME),
            ),
            Breadcrumbs(
              h,
              { label: "Folder path" },
              folded.length === 0
                ? trail
                : [...trail.slice(0, 1), foldedMenu, ...trail.slice(-2)],
            ),
            Badge(h, { label: "Public", variant: "neutral" }),
          ),
        endContent: (toolbar) =>
          REPO_STATS.map(({ label, value, icon, action, demo: body }) => {
            const element = toolbar.button({
              element: h.button.on(
                "click",
                TableTreeMessage.PressedDemo({ body, id: `stat-${label}` }),
              ),
              value: label,
            });
            const glyph = Icon(h, { icon, size: "sm" });
            return model.isHeaderNarrow
              ? IconButton(h, {
                  variant: "secondary",
                  size: "sm",
                  icon: glyph,
                  label: `${label}: ${value}`,
                  element,
                })
              : Button(h, {
                  size: "sm",
                  label: action,
                  icon: glyph,
                  endContent: Badge(h, { label: value }),
                  element,
                });
          }),
      }),
      end:
        isSidebarInline &&
        LayoutPanel(h, {
          width: 296,
          padding: 4,
          role: "complementary",
          label: "About this repository",
          isScrollable: false,
        }).children(aboutPanel(h)),
      content: LayoutContent(h, { role: "main", padding: 4 }).children(
        VStack(h, { gap: 6 })
          .onMount(
            HtmlMount.Size().pipe(
              Mount.map(({ width }) => TableTreeMessage.Resized({ width })),
            ),
          )
          .children(
            branchBar,
            entries.length === 0
              ? EmptyState(h, {
                  title: "No matching files",
                  description:
                    "No file or folder in this project matches your search.",
                  headingLevel: 2,
                  actions: Button(h, {
                    label: "Clear search",
                    variant: "secondary",
                    onPress: TableTreeMessage.PressedClear(),
                  }),
                })
              : files,
            readme !== undefined && readmePanel(readme),
            !isSidebarInline && [Divider(h), aboutPanel(h)],
          ),
      ),
    });
  },
});
