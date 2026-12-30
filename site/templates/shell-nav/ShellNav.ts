import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CommandPalette } from "astryx-effect/CommandPalette.ts";
import {
  DropdownMenu,
  type DropdownMenuOption,
} from "astryx-effect/DropdownMenu.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { SideNav, type SideNavRenderMode } from "astryx-effect/SideNav.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { TopNav, type TopNavRenderMode } from "astryx-effect/TopNav.ts";
import { TreeList, type TreeListItemData } from "astryx-effect/TreeList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import {
  File as FileSvg,
  Folder as FolderSvg,
  Play as PlaySvg,
} from "lucide-static";

const File = svg(FileSvg);
const Folder = svg(FolderSvg);
const Play = svg(PlaySvg);

const NAV_WIDTH = { default: 240, min: 180, max: 400 } as const;
const MENU_WIDTH = 280;
const SEARCH_LABEL = "Search files and commands";

type MenuEntry = readonly [label: string, shortcut?: string];

const MENUS: readonly {
  readonly label: string;
  readonly groups: readonly (readonly MenuEntry[])[];
}[] = [
  {
    label: "File",
    groups: [
      [
        ["New File", "⌘N"],
        ["New Window", "⇧⌘N"],
      ],
      [
        ["Open...", "⌘O"],
        ["Save", "⌘S"],
        ["Save As...", "⇧⌘S"],
      ],
      [["Close Editor", "⌘W"]],
    ],
  },
  {
    label: "Edit",
    groups: [
      [
        ["Undo", "⌘Z"],
        ["Redo", "⇧⌘Z"],
      ],
      [
        ["Cut", "⌘X"],
        ["Copy", "⌘C"],
        ["Paste", "⌘V"],
      ],
      [["Find", "⌘F"]],
    ],
  },
  {
    label: "View",
    groups: [
      [["Command Palette", "⌘K"]],
      [
        ["Explorer", "⇧⌘E"],
        ["Search", "⇧⌘F"],
      ],
      [["Toggle Terminal", "⌃`"], ["Zen Mode"]],
    ],
  },
  {
    label: "Window",
    groups: [
      [["Minimize", "⌘M"], ["Zoom"]],
      [
        ["Next Tab", "⌃⇥"],
        ["Previous Tab", "⌃⇧⇥"],
      ],
      [["Bring All to Front"]],
    ],
  },
  {
    label: "Help",
    groups: [
      [["Documentation"], ["Release Notes"], ["Report Issue"], ["About"]],
    ],
  },
];

const COMMANDS = [
  { value: "new-file", label: "New File" },
  { value: "open-file", label: "Open File…" },
  { value: "save-all", label: "Save All" },
  { value: "find-in-files", label: "Find in Files" },
  { value: "toggle-terminal", label: "Toggle Terminal" },
  { value: "go-to-symbol", label: "Go to Symbol…" },
] as const;

const PALETTE_FILES = [
  { value: "appshell", label: "AppShell.tsx" },
  { value: "topnav", label: "TopNav.tsx" },
  { value: "sidenav", label: "SideNav.tsx" },
  { value: "use-theme", label: "useTheme.ts" },
  { value: "theme", label: "theme.ts" },
] as const;

const EDITOR_TABS = ["AppShell.tsx", "TopNav.tsx", "theme.ts"] as const;

const CODE_LINES = [
  "38%",
  "62%",
  "54%",
  null,
  "46%",
  "70%",
  "58%",
  "34%",
  null,
  "50%",
  "66%",
  "42%",
  "60%",
  "28%",
] as const;

const ShellNavMessage = UiSchema.TaggedEnum({
  RequestedOpenNav: {},
  RequestedCloseNav: {},
  ResizedNav: { width: Schema.Number },
  SelectedFile: { file: Schema.String },
  RequestedOpenMenu: { menu: Schema.String },
  RequestedCloseMenu: {},
  PickedMenuItem: { label: Schema.String },
  RequestedOpenPalette: {},
  RequestedClosePalette: {},
  PickedCommand: { value: Schema.String },
  PressedRun: {},
  PressedShare: {},
});
const Message = ShellNavMessage;
type Message = typeof Message.Type;

const Model = Schema.Struct({
  isNavOpen: Schema.Boolean,
  navWidth: Schema.Number,
  selectedFile: Schema.String,
  openMenu: Schema.NullOr(Schema.String),
  isPaletteOpen: Schema.Boolean,
});
type Model = typeof Model.Type;

const styles = stylex.create({
  cappedToPreview: { maxHeight: "100%" },
  search: { width: 240 },
});

// Demo only: replace these toasts with the calls that perform the action.
const demoToast = (uniqueID: string, body: string) =>
  showToast({ body: `Demo: ${body} here`, uniqueID });

const menuButton = (
  h: Html.H<Message>,
  model: Model,
  { label, groups }: (typeof MENUS)[number],
) =>
  DropdownMenu(h, {
    key: `menu-${label}`,
    menuWidth: MENU_WIDTH,
    props: {
      open: model.openMenu === label,
      items: groups.flat().map(([item]) => ({ value: item, label: item })),
    },
    items: groups.flatMap((group, index): DropdownMenuOption<Message>[] => [
      ...(index > 0 ? [{ type: "divider" as const }] : []),
      ...group.map(([item, shortcut]) => ({
        value: item,
        endContent:
          shortcut === undefined
            ? undefined
            : Kbd(h, { key: item, keys: shortcut }),
      })),
    ]),
    onEmit: {
      RequestedOpen: () => Message.RequestedOpenMenu({ menu: label }),
      RequestedClose: () => Message.RequestedCloseMenu(),
      Picked: ({ value }) => Message.PickedMenuItem({ label: value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    renderTrigger: ({ trigger }) =>
      Button(h, {
        label,
        variant: "ghost",
        size: "sm",
        element: trigger({ element: h.button }),
      }),
  });

const searchField = (h: Html.H<Message>) =>
  h.div
    .class(
      stylex.props(stackItem({ size: "fill" }), styles.search).className ?? "",
    )
    .children(
      TextInput(h, {
        key: "search",
        label: SEARCH_LABEL,
        isLabelHidden: true,
        isReadOnly: true,
        size: "sm",
        width: "100%",
        placeholder: `${SEARCH_LABEL}…`,
        props: { value: "" },
        element: h.input
          .attr("aria-haspopup", "dialog")
          .on("click", Message.RequestedOpenPalette())
          .on(
            "keydown",
            ({ key }) =>
              key === "Enter" || key === " "
                ? Message.RequestedOpenPalette()
                : undefined,
            { preventDefault: true },
          ),
      }),
    );

const barActions = (h: Html.H<Message>) => [
  searchField(h),
  Tooltip(h, {
    key: "run-tooltip",
    content: "Run",
    view: (tooltip) =>
      IconButton(h, {
        label: "Run project",
        variant: "ghost",
        icon: Icon(h, { icon: Play, size: "sm" }),
        onPress: Message.PressedRun(),
        tooltip: tooltip.trigger,
      }),
  }),
  h.div
    .class(stylex.props(stackItem({ size: "static" })).className ?? "")
    .children(
      Button(h, {
        label: "Share",
        variant: "secondary",
        onPress: Message.PressedShare(),
      }),
    ),
];

const menuBar = (
  h: Html.H<Message>,
  model: Model,
  renderMode: TopNavRenderMode,
) =>
  TopNav(h, {
    renderMode,
    label: "Astryx Studio menu bar",
    startContent:
      renderMode === "default" || renderMode === "drawer-content"
        ? MENUS.map((menu) => menuButton(h, model, menu))
        : undefined,
    endContent:
      renderMode === "default" || renderMode === "mobile-bar"
        ? barActions(h)
        : undefined,
  });

const fileTree = (
  h: Html.H<Message>,
  model: Model,
): readonly TreeListItemData<Message>[] => {
  const row = (name: string, icon: Glyph) => ({
    id: name,
    label: Text(h, { maxLines: 1 }).children(name),
    startContent: Icon(h, { icon, size: "xsm" }),
  });
  const file = (name: string): TreeListItemData<Message> => ({
    ...row(name, File),
    isSelected: name === model.selectedFile,
    onPress: Message.SelectedFile({ file: name }),
  });
  const folder = (
    name: string,
    children: readonly TreeListItemData<Message>[],
    isExpanded = true,
  ): TreeListItemData<Message> => ({
    ...row(name, Folder),
    isExpanded,
    children,
  });
  return [
    folder("src", [
      folder("components", [
        file("AppShell.tsx"),
        file("TopNav.tsx"),
        file("SideNav.tsx"),
      ]),
      folder("hooks", [file("useTheme.ts"), file("useResizable.ts")]),
      file("index.tsx"),
      file("App.tsx"),
    ]),
    folder("public", [file("favicon.ico"), file("robots.txt")], false),
    file("package.json"),
    file("tsconfig.json"),
    file("README.md"),
  ];
};

const sideNav = (
  h: Html.H<Message>,
  model: Model,
  renderMode: SideNavRenderMode,
) =>
  SideNav(h, {
    renderMode,
    resizable: {
      width: model.navWidth,
      minWidth: NAV_WIDTH.min,
      maxWidth: NAV_WIDTH.max,
      onWidthChange: (width) => Message.ResizedNav({ width }),
    },
    children: TreeList(h, {
      "aria-label": "Files",
      items: fileTree(h, model),
      density: "compact",
    }),
  });

const editor = (h: Html.H<Message>) => {
  const block = (width: number | string, height: number) =>
    Card(h, { variant: "muted", padding: 0, width, height });
  return Layout(h, {
    height: "fill",
    header: LayoutHeader(
      h,
      { hasDivider: true, padding: 6 },
      HStack(h, { gap: 2 }).children(EDITOR_TABS.map(() => block(132, 36))),
    ),
    content: LayoutContent(h, { padding: 6 }).children(
      VStack(h, { gap: 2 }).children(
        CODE_LINES.map((width) =>
          width === null
            ? block(1, 14)
            : HStack(h, { gap: 3, vAlign: "center" }).children(
                block(20, 14),
                block(width, 14),
              ),
        ),
      ),
    ),
  });
};

export const ShellNav = Html.component({
  name: "ShellNav",
  model: Model,
  message: ShellNavMessage,
}).make({
  init: () => ({
    isNavOpen: false,
    navWidth: NAV_WIDTH.default,
    selectedFile: "AppShell.tsx",
    openMenu: null,
    isPaletteOpen: false,
  }),
  update: {
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
    ResizedNav: ($, { width }) => $.evolve({ navWidth: () => width }),
    SelectedFile: ($, { file }) =>
      $.evolve({ selectedFile: () => file, isNavOpen: false }),
    RequestedOpenMenu: ($, { menu }) => $.evolve({ openMenu: () => menu }),
    RequestedCloseMenu: ($) => $.evolve({ openMenu: () => null }),
    PickedMenuItem: ($, { label }) => {
      const closed = { openMenu: () => null, isNavOpen: false };
      return label === "Command Palette"
        ? $.evolve({ ...closed, isPaletteOpen: true })
        : $.evolve(closed).send(
            ToastProvider,
            demoToast("menu", `${label} would run`),
          );
    },
    RequestedOpenPalette: ($) => $.evolve({ isPaletteOpen: true }),
    RequestedClosePalette: ($) => $.evolve({ isPaletteOpen: false }),
    PickedCommand: ($, { value }) => {
      const closed = $.evolve({ isPaletteOpen: false });
      const command = COMMANDS.find((item) => item.value === value);
      const file = PALETTE_FILES.find((item) => item.value === value);
      if (command !== undefined)
        return closed.send(
          ToastProvider,
          demoToast("command", `${command.label} would run`),
        );
      return file === undefined
        ? closed
        : closed.send(
            ToastProvider,
            demoToast("command", `${file.label} would open`),
          );
    },
    PressedRun: ($) =>
      $.send(ToastProvider, demoToast("run", "the project would run")),
    PressedShare: ($) =>
      $.send(ToastProvider, demoToast("share", "sharing would start")),
  },
  subscriptions: () => [
    HtmlSubscription.shortcuts([
      {
        key: "k",
        mod: true,
        whileTyping: true,
        message: Message.RequestedOpenPalette(),
      },
    ]),
  ],
  view: (h, model) =>
    AppShell(h, {
      xstyle: styles.cappedToPreview,
      contentPadding: 0,
      topNav: (renderMode) => menuBar(h, model, renderMode),
      sideNav: (renderMode) => sideNav(h, model, renderMode),
      mobileNav: {
        props: { open: model.isNavOpen },
        onEmit: {
          RequestedOpen: () => Message.RequestedOpenNav(),
          RequestedClose: () => Message.RequestedCloseNav(),
        },
      },
      children: [
        editor(h),
        CommandPalette(h, {
          props: { open: model.isPaletteOpen },
          label: SEARCH_LABEL,
          items: [...COMMANDS, ...PALETTE_FILES],
          onEmit: {
            RequestedClose: () => Message.RequestedClosePalette(),
            Picked: ({ value }) => Message.PickedCommand({ value }),
          },
        }),
      ],
    }),
});
