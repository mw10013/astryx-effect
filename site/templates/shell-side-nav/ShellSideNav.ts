import {
  durationVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { AlertDialog } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav, type SideNavRenderMode } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import { StatusDot, type StatusDotVariant } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  BookOpen as BookOpenSvg,
  Building2 as Building2Svg,
  CircleUser as CircleUserSvg,
  Code as CodeSvg,
  Ellipsis as EllipsisSvg,
  Plus as PlusSvg,
  Search as SearchSvg,
  Settings as SettingsSvg,
  Sparkles as SparklesSvg,
  User as UserSvg,
} from "lucide-static";

const BookOpen = svg(BookOpenSvg);
const Building2 = svg(Building2Svg);
const CircleUser = svg(CircleUserSvg);
const Code = svg(CodeSvg);
const Ellipsis = svg(EllipsisSvg);
const Plus = svg(PlusSvg);
const Search = svg(SearchSvg);
const Settings = svg(SettingsSvg);
const Sparkles = svg(SparklesSvg);
const User = svg(UserSvg);

const NAV_WIDTH = { default: 300, min: 220, max: 420 } as const;

const WorkspaceName = Schema.Literals(["Personal", "Acme Corp", "Open Source"]);
type WorkspaceName = typeof WorkspaceName.Type;

interface Conversation {
  readonly label: string;
  readonly status: StatusDotVariant;
  readonly statusLabel: string;
}

interface Workspace {
  readonly name: WorkspaceName;
  readonly icon: Glyph;
  readonly chats: readonly Conversation[];
}

const WORKSPACES: readonly Workspace[] = [
  {
    name: "Personal",
    icon: User,
    chats: [
      {
        label: "Weekend trip planning",
        status: "success",
        statusLabel: "Active",
      },
      {
        label: "Recipe ideas for the week",
        status: "neutral",
        statusLabel: "Idle",
      },
      {
        label: "Book recommendations",
        status: "warning",
        statusLabel: "Needs review",
      },
      { label: "Home workout plan", status: "neutral", statusLabel: "Idle" },
    ],
  },
  {
    name: "Acme Corp",
    icon: Building2,
    chats: [
      {
        label: "Q3 roadmap draft",
        status: "accent",
        statusLabel: "In progress",
      },
      {
        label: "Customer onboarding flow",
        status: "success",
        statusLabel: "Active",
      },
      {
        label: "Pricing strategy review",
        status: "warning",
        statusLabel: "Needs review",
      },
      { label: "Standup summary", status: "neutral", statusLabel: "Idle" },
    ],
  },
  {
    name: "Open Source",
    icon: Code,
    chats: [
      {
        label: "StyleX migration notes",
        status: "accent",
        statusLabel: "In progress",
      },
      {
        label: "Skeleton loading states",
        status: "success",
        statusLabel: "Active",
      },
      { label: "Accessibility audit", status: "error", statusLabel: "Blocked" },
      { label: "Release notes v4.0", status: "neutral", statusLabel: "Idle" },
    ],
  },
];

const SELECTED_CHAT = "StyleX migration notes";

const MENU_ITEMS = [
  { label: "New chat", icon: Plus },
  { label: "Search", icon: Search },
  { label: "Library", icon: BookOpen },
] as const;

const ACCOUNT_ITEMS = [
  { label: "Settings", icon: Settings },
  { label: "Sarah Chen", icon: CircleUser },
] as const;

const MESSAGES = [
  { role: "assistant", width: "78%", height: 104 },
  { role: "user", width: "48%", height: 48 },
  { role: "assistant", width: "64%", height: 132 },
  { role: "user", width: "38%", height: 40 },
] as const;

const CONVERSATION_OPTIONS = [
  { value: "pin", label: "Pin" },
  { value: "rename", label: "Rename" },
  { value: "archive", label: "Archive" },
  { value: "delete", label: "Delete" },
] as const;

const OPTION_VERBS: Readonly<Record<string, string>> = {
  pin: "pinned",
  rename: "renamed",
  archive: "archived",
};

// Demo only: replace these toasts with the calls that act on the conversation.
const demoToast = (chat: string, verb: string) =>
  showToast({
    body: `Demo: ${chat} would be ${verb} here`,
    uniqueID: `${verb}-${chat}`,
  });

const ShellSideNavMessage = UiSchema.TaggedEnum({
  RequestedOpenNav: {},
  RequestedCloseNav: {},
  PressedNavLink: {},
  ChangedNavCollapsed: { isCollapsed: Schema.Boolean },
  ResizedNav: { width: Schema.Number },
  ToggledWorkspace: { name: WorkspaceName, open: Schema.Boolean },
  RequestedOptionsOpen: { chat: Schema.String },
  RequestedOptionsClose: {},
  PickedOption: { chat: Schema.String, value: Schema.String },
  RequestedConfirmClose: {},
  PressedConfirmDelete: {},
});
const Message = ShellSideNavMessage;
type Message = typeof Message.Type;

const Model = Schema.Struct({
  isNavOpen: Schema.Boolean,
  isNavCollapsed: Schema.Boolean,
  navWidth: Schema.Number,
  closedWorkspaces: Schema.Array(WorkspaceName),
  optionsOpenFor: Schema.NullOr(Schema.String),
  confirmingDelete: Schema.NullOr(Schema.String),
});
type Model = typeof Model.Type;

const styles = stylex.create({
  // Capped to the preview frame.
  shell: { maxHeight: "100%" },
  // Layout's `contentWidth={768}`.
  contentColumn: {
    width: "100%",
    maxWidth: 768,
    marginInline: "auto",
  },
  // Astryx's `useContainerReveal`: the options button shows while the row is
  // hovered or holds focus, under a coarse pointer, and while its menu is
  // open; at rest it stays in the tab order, out of the layout, at the row's
  // end.
  revealContainer: {
    position: "relative",
    "--_reveal-opacity": {
      default: 0,
      ":hover": { "@media (hover: hover)": 1 },
      ":focus-within": 1,
      "@media (pointer: coarse)": 1,
    },
    "--_reveal-position": {
      default: "absolute",
      ":hover": { "@media (hover: hover)": "static" },
      ":focus-within": "static",
      "@media (pointer: coarse)": "static",
    },
  },
  revealActive: {
    "--_reveal-opacity": {
      default: 1,
      ":hover": { "@media (hover: hover)": 1 },
      ":focus-within": 1,
      "@media (pointer: coarse)": 1,
    },
    "--_reveal-position": {
      default: "static",
      ":hover": { "@media (hover: hover)": "static" },
      ":focus-within": "static",
      "@media (pointer: coarse)": "static",
    },
  },
  reveal: {
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    opacity: "var(--_reveal-opacity, 1)",
    position: "var(--_reveal-position, static)",
    insetInlineEnd: spacingVars["--spacing-2"],
  },
});

// Literal-valued styles fall outside `StyleXStyles`, which `props` takes,
// though StyleX compiles them.
const sx = (...style: stylex.StyleXArray<unknown>[]) =>
  stylex.props(style as never).className ?? "";

/** A SideNavSection with its header hidden: a group named by `title`. */
const section = <M>(
  h: Html.H<M>,
  title: string,
  items: readonly View.Content<M>[],
) => SideNavSection(h, { title, isHeaderHidden: true, children: items });

/** A top-level link row; on the collapsed rail, its icon alone. */
const linkItem = (
  h: Html.H<Message>,
  model: Model,
  { label, icon }: { readonly label: string; readonly icon: Glyph },
) =>
  SideNavItem(h, {
    label,
    icon,
    href: "#",
    isNavCollapsed: model.isNavCollapsed,
  }).on("click", Message.PressedNavLink());

const conversationItem = (
  h: Html.H<Message>,
  model: Model,
  chat: Conversation,
) => {
  const isMenuOpen = model.optionsOpenFor === chat.label;
  return SideNavItem(h, {
    label: chat.label,
    href: "#",
    isSelected: chat.label === SELECTED_CHAT,
    endContent: StatusDot(h, {
      variant: chat.status,
      label: chat.statusLabel,
    }),
    actions: h.span.class(sx(styles.reveal)).children(
      Tooltip(h, {
        key: `options-tooltip-${chat.label}`,
        content: "Conversation options",
        view: (tooltip) =>
          DropdownMenu(h, {
            key: `options-${chat.label}`,
            menuWidth: 160,
            props: {
              open: isMenuOpen,
              items: CONVERSATION_OPTIONS,
              align: "end",
            },
            onEmit: {
              RequestedOpen: () =>
                Message.RequestedOptionsOpen({ chat: chat.label }),
              RequestedClose: () => Message.RequestedOptionsClose(),
              Picked: ({ value }) =>
                Message.PickedOption({ chat: chat.label, value }),
              Highlighted: () => undefined,
              RequestedQuery: () => undefined,
              Settled: () => undefined,
            },
            renderTrigger: ({ trigger }) =>
              IconButton(h, {
                label: "Conversation options",
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: Ellipsis }),
                element: trigger({ element: h.button }),
                tooltip: tooltip.trigger,
              }),
          }),
      }),
    ),
  })
    .class(sx(styles.revealContainer, isMenuOpen && styles.revealActive))
    .on("click", Message.PressedNavLink());
};

/**
 * A workspace row that opens and closes its conversations. On the collapsed
 * rail, its icon opens them in a flyout.
 */
const workspaceItem = (
  h: Html.H<Message>,
  model: Model,
  workspace: Workspace,
) =>
  SideNavItem(h, {
    label: workspace.name,
    icon: workspace.icon,
    isNavCollapsed: model.isNavCollapsed,
    collapsible: {
      key: workspace.name,
      props: { open: !model.closedWorkspaces.includes(workspace.name) },
      onEmit: {
        Toggled: ({ open }) =>
          Message.ToggledWorkspace({ name: workspace.name, open }),
        Settled: () => undefined,
      },
    },
    children: VStack(h, { gap: 0.5 }).children(
      ...workspace.chats.map((chat) => conversationItem(h, model, chat)),
    ),
  });

const sideNav = (
  h: Html.H<Message>,
  model: Model,
  renderMode: SideNavRenderMode,
) =>
  SideNav(h, {
    renderMode,
    collapsible: {
      isCollapsed: model.isNavCollapsed,
      onCollapsedChange: (isCollapsed) =>
        Message.ChangedNavCollapsed({ isCollapsed }),
    },
    resizable: {
      width: model.navWidth,
      minWidth: NAV_WIDTH.min,
      maxWidth: NAV_WIDTH.max,
      onWidthChange: (width) => Message.ResizedNav({ width }),
    },
    header: SideNavHeading(h, {
      heading: "AI Assistant",
      headingHref: "#",
      icon: NavIcon(h, { icon: Icon(h, { icon: Sparkles, size: "sm" }) }),
      isNavCollapsed: model.isNavCollapsed,
    }),
    footer: section(
      h,
      "Account",
      ACCOUNT_ITEMS.map((item) => linkItem(h, model, item)),
    ),
    children: [
      section(
        h,
        "Menu",
        MENU_ITEMS.map((item) => linkItem(h, model, item)),
      ),
      Divider(h, {}),
      section(
        h,
        "Workspaces",
        WORKSPACES.map((workspace) => workspaceItem(h, model, workspace)),
      ),
    ],
  });

const confirmDialog = (h: Html.H<Message>, model: Model) =>
  AlertDialog(
    h,
    {
      props: {
        open: model.confirmingDelete !== null,
        id: "shell-side-nav-confirm",
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.RequestedConfirmClose(),
        Settled: () => undefined,
      },
    },
    (dialog) =>
      Layout(h, {
        content: LayoutContent(h).children(
          dialog
            .title(Heading(h, { level: 2 }))
            .children(`Delete ${model.confirmingDelete ?? ""}?`),
          dialog
            .description(Text(h, { as: "p", color: "secondary" }))
            .children("This demo won't delete anything."),
        ),
        footer: LayoutFooter(
          h,
          {},
          HStack(h, { gap: 2, hAlign: "end", wrap: "wrap" }).children(
            Button(h, {
              label: "Cancel",
              variant: "ghost",
              element: dialog.initialFocus(dialog.close(h.button)),
            }),
            Button(h, {
              label: "Delete",
              variant: "destructive",
              onPress: Message.PressedConfirmDelete(),
            }),
          ),
        ),
      }),
  );

/**
 * Astryx's `shell-side-nav` template: an AI assistant's app shell, a side nav
 * of menu links and workspaces of conversations beside a chat whose messages
 * are placeholder cards. The nav collapses to an icon rail, where each row's
 * label shows in a tooltip and each workspace opens its conversations in a
 * flyout, and resizes by its edge; each conversation's options menu shows a demo toast, and its
 * Delete asks to confirm first. Below 768px the nav is in a drawer.
 */
export const ShellSideNav = Html.component({
  name: "ShellSideNav",
  model: Model,
  message: ShellSideNavMessage,
}).make({
  init: () => ({
    isNavOpen: false,
    isNavCollapsed: false,
    navWidth: NAV_WIDTH.default,
    closedWorkspaces: [],
    optionsOpenFor: null,
    confirmingDelete: null,
  }),
  update: {
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
    PressedNavLink: ($) => $.evolve({ isNavOpen: false }),
    ChangedNavCollapsed: ($, { isCollapsed }) =>
      $.evolve({ isNavCollapsed: () => isCollapsed }),
    ResizedNav: ($, { width }) => $.evolve({ navWidth: () => width }),
    ToggledWorkspace: ($, { name, open }) =>
      $.evolve({
        closedWorkspaces: (closed) =>
          open
            ? closed.filter((other) => other !== name)
            : [...closed.filter((other) => other !== name), name],
      }),
    RequestedOptionsOpen: ($, { chat }) =>
      $.evolve({ optionsOpenFor: () => chat }),
    RequestedOptionsClose: ($) => $.evolve({ optionsOpenFor: () => null }),
    PickedOption: ($, { chat, value }) => {
      if (value === "delete") {
        return $.evolve({
          optionsOpenFor: () => null,
          confirmingDelete: () => chat,
        });
      }
      const closed = $.evolve({ optionsOpenFor: () => null });
      const verb = OPTION_VERBS[value];
      return verb === undefined
        ? closed
        : closed.send(ToastProvider, demoToast(chat, verb));
    },
    RequestedConfirmClose: ($) => $.evolve({ confirmingDelete: () => null }),
    PressedConfirmDelete: ($) => {
      const closed = $.evolve({ confirmingDelete: () => null });
      return $.model.confirmingDelete === null
        ? closed
        : closed.send(
            ToastProvider,
            demoToast($.model.confirmingDelete, "deleted"),
          );
    },
  },
  view: (h, model) =>
    AppShell(h, {
      xstyle: styles.shell,
      sideNav: (renderMode) =>
        sideNav(
          h,
          {
            ...model,
            // The rail is the wide layout's alone.
            isNavCollapsed: model.isNavCollapsed && renderMode === "default",
          },
          renderMode,
        ),
      mobileNav: {
        props: { open: model.isNavOpen },
        onEmit: {
          RequestedOpen: () => Message.RequestedOpenNav(),
          RequestedClose: () => Message.RequestedCloseNav(),
        },
      },
      children: [
        Layout(h, {
          height: "fill",
          content: LayoutContent(h, { padding: 6 }).children(
            VStack(h, { gap: 5, xstyle: styles.contentColumn }).children(
              ...MESSAGES.map((message) =>
                HStack(h, {
                  hAlign: message.role === "assistant" ? "start" : "end",
                }).children(
                  Card(h, {
                    variant: "muted",
                    padding: 0,
                    width: message.width,
                    height: message.height,
                  }),
                ),
              ),
            ),
          ),
          footer: LayoutFooter(
            h,
            {},
            Card(h, {
              variant: "muted",
              padding: 0,
              width: "100%",
              height: 56,
              xstyle: styles.contentColumn,
            }),
          ),
        }),
        confirmDialog(h, model),
      ],
    }),
});
