import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { AlertDialog } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { StatusDot, type StatusDotVariant } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  CircleUser,
  Code,
  Ellipsis,
  type IconNode,
  Plus,
  Search,
  Settings,
  Sparkles,
  User,
} from "lucide";

const NAV_WIDTH = { default: 300, min: 220, max: 420 } as const;
const KEYBOARD_STEP = 10;
const KEYBOARD_LARGE_STEP = 50;

const WorkspaceName = Schema.Literals(["Personal", "Acme Corp", "Open Source"]);
type WorkspaceName = typeof WorkspaceName.Type;

interface Conversation {
  readonly label: string;
  readonly status: StatusDotVariant;
  readonly statusLabel: string;
}

interface Workspace {
  readonly name: WorkspaceName;
  readonly icon: IconNode;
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
  PressedCollapseToggle: {},
  ResizedNav: { width: Schema.Number },
  PressedWorkspace: { name: WorkspaceName },
  RequestedOptionsOpen: { chat: Schema.String },
  RequestedOptionsClose: {},
  PickedOption: { chat: Schema.String, value: Schema.String },
  RequestedFlyoutOpen: { name: WorkspaceName },
  RequestedFlyoutClose: {},
  RequestedConfirmClose: {},
  PressedConfirmDelete: {},
});
const Message = ShellSideNavMessage;
type Message = typeof Message.Type;

const Model = Schema.Struct({
  isNavCollapsed: Schema.Boolean,
  navWidth: Schema.Number,
  closedWorkspaces: Schema.Array(WorkspaceName),
  optionsOpenFor: Schema.NullOr(Schema.String),
  flyoutOpenFor: Schema.NullOr(WorkspaceName),
  confirmingDelete: Schema.NullOr(Schema.String),
});
type Model = typeof Model.Type;

const clampWidth = (width: number) =>
  Math.round(Math.min(NAV_WIDTH.max, Math.max(NAV_WIDTH.min, width)));

const styles = stylex.create({
  // Astryx's AppShell at `height="fill"`, capped to the preview frame.
  shell: {
    display: "flex",
    height: "100dvh",
    maxHeight: "100%",
    overflow: "clip",
    backgroundColor: colorVars["--color-background-body"],
  },
  // The AppShell's side nav panel, on the body background, with the resize
  // handle over its inline-end edge.
  navPanel: {
    position: "relative",
    display: "flex",
    flexShrink: 0,
    height: "100%",
    overflow: "clip",
  },
  navWidth: (width: string) => ({ width }),
  navCollapsed: { width: spacingVars["--spacing-12"] },
  main: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    backgroundColor: colorVars["--color-background-surface"],
  },
  // Layout's `contentWidth={768}`.
  contentColumn: {
    width: "100%",
    maxWidth: 768,
    marginInline: "auto",
  },
  // SideNavHeading with `headingHref` and no menu: the whole heading is one
  // link, with the NavIcon at its inline start.
  heading: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    minHeight: spacingVars["--spacing-8"],
    paddingInlineStart: 0,
    paddingInlineEnd: spacingVars["--spacing-2"],
    boxSizing: "border-box",
    textDecoration: "none",
    color: "inherit",
    borderRadius: radiusVars["--radius-element"],
    cursor: "pointer",
    backgroundColor: {
      default: "transparent",
      ":hover": { "@media (hover: hover)": colorVars["--color-overlay-hover"] },
    },
  },
  headingCollapsed: {
    justifyContent: "center",
    paddingInline: 0,
    backgroundColor: "transparent",
  },
  headingText: {
    flex: 1,
    minWidth: 0,
    fontSize: typeScaleVars["--text-large-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-large-leading"],
    color: colorVars["--color-text-primary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  // SideNavSection.
  section: {
    display: "flex",
    flexDirection: "column",
    paddingBlock: spacingVars["--spacing-1"],
  },
  sectionItems: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
  railItems: { alignItems: "center" },
  // A collapsed rail row holds only its icon, in a fixed square.
  railItem: {
    justifyContent: "center",
    width: sizeVars["--size-element-md"],
    height: sizeVars["--size-element-md"],
    paddingInline: 0,
  },
  label: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  endContent: { flexShrink: 0, display: "flex", alignItems: "center" },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: spacingVars["--spacing-6"],
    flexShrink: 0,
    transitionProperty: "transform",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronOpen: { transform: "rotate(180deg)" },
  // The nested group, which closes to nothing and stops clipping once open.
  children: {
    display: "grid",
    gridTemplateRows: "1fr",
    overflow: "visible",
    transitionProperty: "grid-template-rows",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  childrenClosed: { gridTemplateRows: "0fr", overflow: "hidden" },
  childrenInner: { minHeight: 0, minWidth: 0 },
  // The primary link of a row with actions, indented one nesting step.
  splitAction: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flex: 1,
    minWidth: 0,
    paddingInlineStart: spacingVars["--spacing-6"],
    color: "inherit",
    textDecoration: "none",
    outline: "none",
  },
  actions: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  // Astryx's `useContainerReveal`: the options button shows while the row is
  // hovered or holds focus, under a coarse pointer, and while its menu is
  // open; at rest it stays in the tab order, out of the layout.
  revealContainer: {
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
  },
  railFooter: { display: "flex", justifyContent: "center", flex: 1 },
  // ResizeHandle at `position="overlay"`: a 16px grab zone over the nav's
  // inline-end edge, with a line that shows on hover, focus and drag.
  resizeHandle: {
    position: "absolute",
    zIndex: 2,
    insetInlineEnd: 0,
    top: 0,
    bottom: 0,
    width: spacingVars["--spacing-4"],
    display: "flex",
    justifyContent: "flex-end",
    cursor: "col-resize",
    touchAction: "none",
    userSelect: "none",
    outlineOffset: {
      default: "0",
      ":focus-visible": "-2px",
    },
  },
  resizeLine: {
    width: 1,
    height: "100%",
    backgroundColor: "transparent",
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  resizeLineShown: {
    backgroundColor: {
      default: "transparent",
      ":is(:hover > *)": colorVars["--color-border-emphasized"],
      ":is(:focus-visible > *)": colorVars["--color-border-emphasized"],
    },
  },
});

// Literal-valued styles fall outside `StyleXStyles`, which `props` takes,
// though StyleX compiles them.
const sx = (...style: stylex.StyleXArray<unknown>[]) =>
  stylex.props(style as never).className ?? "";

/**
 * Follows a drag on the resize handle, and the arrow keys, Home and End on
 * it, as the nav's next width in pixels, measured from the nav's start edge.
 */
const ResizeNav = Mount.makeStream(
  "ShellSideNav.ResizeNav",
  {},
  (handle: HTMLElement) => {
    const nav = handle.parentElement ?? handle;
    const isRtl = () => getComputedStyle(handle).direction === "rtl";
    const navWidth = () => nav.getBoundingClientRect().width;
    const grab = Stream.fromEventListener<PointerEvent>(
      handle,
      "pointerdown",
    ).pipe(
      Stream.tap((event) =>
        Effect.sync(() => {
          event.preventDefault();
          handle.setPointerCapture(event.pointerId);
          handle.focus();
        }),
      ),
      Stream.drain,
    );
    const drag = Stream.fromEventListener<PointerEvent>(
      handle,
      "pointermove",
    ).pipe(
      Stream.filter((event) => handle.hasPointerCapture(event.pointerId)),
      Stream.map((event) => {
        const box = nav.getBoundingClientRect();
        return isRtl() ? box.right - event.clientX : event.clientX - box.left;
      }),
    );
    const keyWidth = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return undefined;
      }
      const step = event.shiftKey ? KEYBOARD_LARGE_STEP : KEYBOARD_STEP;
      const grow = isRtl() ? -step : step;
      switch (event.key) {
        case "ArrowRight": {
          return navWidth() + grow;
        }
        case "ArrowLeft": {
          return navWidth() - grow;
        }
        case "Home": {
          return NAV_WIDTH.min;
        }
        case "End": {
          return NAV_WIDTH.max;
        }
        default: {
          return undefined;
        }
      }
    };
    const keys = Stream.fromEventListener<KeyboardEvent>(
      handle,
      "keydown",
    ).pipe(
      Stream.map((event) => ({ event, width: keyWidth(event) })),
      Stream.filter(
        (key): key is { event: KeyboardEvent; width: number } =>
          key.width !== undefined,
      ),
      Stream.tap(({ event }) =>
        Effect.sync(() => {
          event.preventDefault();
        }),
      ),
      Stream.map(({ width }) => width),
    );
    return Stream.mergeAll([grab, drag, keys], { concurrency: "unbounded" });
  },
);

/** A SideNavSection with its header hidden: a group named by `title`. */
const section = <M>(
  h: Html.H<M>,
  title: string,
  isCollapsed: boolean,
  items: readonly View.Input<M>[],
) =>
  h.div
    .class(sx(styles.section))
    .attr("role", "group")
    .attr("aria-label", title)
    .children(
      h.div
        .class(sx(styles.sectionItems, isCollapsed && styles.railItems))
        .children(...items),
    );

const railItemClass = sx(
  focusOutlineStyles.focusVisible,
  navItemStyles.item,
  interactionOverlayStyles.backgroundColor,
  navItemStyles.md,
  styles.railItem,
);

/** A top-level link row, or its icon alone on the collapsed rail. */
const linkItem = <M>(
  h: Html.H<M>,
  isCollapsed: boolean,
  { label, icon }: { readonly label: string; readonly icon: IconNode },
) =>
  isCollapsed
    ? Tooltip(h, {
        key: label,
        content: label,
        props: { side: "inline-end" },
        view: (tooltip) =>
          tooltip
            .trigger(h.a)
            .class(railItemClass)
            .attr("href", "#")
            .attr("aria-label", label)
            .children(Icon(h, { icon, size: "sm", color: "secondary" })),
      })
    : SideNavItem(h, { label, icon, href: "#" });

const conversationItem = (
  h: Html.H<Message>,
  model: Model,
  chat: Conversation,
) => {
  const isSelected = chat.label === SELECTED_CHAT;
  const isMenuOpen = model.optionsOpenFor === chat.label;
  return h.div
    .class(sx(styles.revealContainer, isMenuOpen && styles.revealActive))
    .children(
      h.div
        .class(
          sx(
            navItemStyles.item,
            interactionOverlayStyles.backgroundColor,
            navItemStyles.md,
            focusOutlineStyles.focusWithinFirstChild,
            isSelected && navItemStyles.selected,
          ),
        )
        .children(
          h.a
            .class(sx(styles.splitAction))
            .attr("href", "#")
            .attr("aria-current", isSelected ? "page" : undefined)
            .children(
              h.span.class(sx(styles.label)).children(chat.label),
              h.span.class(sx(styles.endContent)).children(
                StatusDot(h, {
                  variant: chat.status,
                  label: chat.statusLabel,
                }),
              ),
            ),
          h.span.class(sx(styles.actions, styles.reveal)).children(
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
        ),
    );
};

/** A workspace row that opens and closes its conversations. */
const workspaceItem = (
  h: Html.H<Message>,
  model: Model,
  workspace: Workspace,
) => {
  const isOpen = !model.closedWorkspaces.includes(workspace.name);
  const groupId = `shell-side-nav-${workspace.name.replaceAll(" ", "-").toLowerCase()}`;
  return h.div.children(
    h.button
      .class(
        sx(
          focusOutlineStyles.focusVisible,
          navItemStyles.item,
          interactionOverlayStyles.backgroundColor,
          navItemStyles.md,
        ),
      )
      .attr("type", "button")
      .attr("aria-expanded", isOpen ? "true" : "false")
      .attr("aria-controls", groupId)
      .on("click", Message.PressedWorkspace({ name: workspace.name }))
      .children(
        Icon(h, { icon: workspace.icon, size: "sm", color: "secondary" }),
        h.span.class(sx(styles.label)).children(workspace.name),
        h.span
          .class(sx(styles.chevron, isOpen && styles.chevronOpen))
          .children(Icon(h, { icon: ChevronDown, size: "sm" })),
      ),
    h.div
      .class(sx(styles.children, !isOpen && styles.childrenClosed))
      .attr("id", groupId)
      .attr("role", "group")
      .attr("aria-label", workspace.name)
      .attr("aria-hidden", isOpen ? undefined : "true")
      .attr("inert", isOpen ? undefined : "")
      .children(
        h.div
          .class(sx(styles.childrenInner))
          .children(
            VStack(h, { gap: 0.5 }).children(
              ...workspace.chats.map((chat) =>
                conversationItem(h, model, chat),
              ),
            ),
          ),
      ),
  );
};

/** On the collapsed rail, a workspace's icon opens its conversations. */
const workspaceRailItem = (
  h: Html.H<Message>,
  model: Model,
  workspace: Workspace,
) =>
  DropdownMenu(h, {
    key: `flyout-${workspace.name}`,
    menuWidth: 220,
    props: {
      open: model.flyoutOpenFor === workspace.name,
      items: workspace.chats.map((chat) => ({
        value: chat.label,
        label: chat.label,
      })),
      side: "inline-end",
    },
    onEmit: {
      RequestedOpen: () =>
        Message.RequestedFlyoutOpen({ name: workspace.name }),
      RequestedClose: () => Message.RequestedFlyoutClose(),
      Picked: () => Message.RequestedFlyoutClose(),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    renderTrigger: ({ trigger }) =>
      trigger({ element: h.button })
        .class(railItemClass)
        .attr("type", "button")
        .attr("aria-label", workspace.name)
        .children(
          Icon(h, { icon: workspace.icon, size: "sm", color: "secondary" }),
        ),
  });

const heading = <M>(h: Html.H<M>, isCollapsed: boolean) =>
  h.a
    .class(
      sx(
        focusOutlineStyles.focusVisible,
        styles.heading,
        isCollapsed && styles.headingCollapsed,
      ),
    )
    .attr("href", "#")
    .attr("aria-label", isCollapsed ? "AI Assistant" : undefined)
    .children(
      NavIcon(h, { icon: Icon(h, { icon: Sparkles, size: "sm" }) }),
      isCollapsed
        ? null
        : h.span.class(sx(styles.headingText)).children("AI Assistant"),
    );

const sideNav = (h: Html.H<Message>, model: Model) => {
  const isCollapsed = model.isNavCollapsed;
  const collapseToggle = IconButton(h, {
    label: isCollapsed ? "Expand sidebar" : "Collapse sidebar",
    variant: "ghost",
    size: "sm",
    icon: h.span
      .class(sx(styles.chevron, isCollapsed && styles.chevronOpen))
      .children(Icon(h, { icon: ChevronLeft, size: "sm", color: "inherit" })),
    onPress: Message.PressedCollapseToggle(),
  })
    .attr("aria-expanded", isCollapsed ? "false" : "true")
    .attr("aria-controls", "shell-side-nav-rail");
  return SideNav(h, {
    xstyle: isCollapsed
      ? styles.navCollapsed
      : styles.navWidth(`${String(model.navWidth)}px`),
    header: heading(h, isCollapsed),
    footer: section(
      h,
      "Account",
      isCollapsed,
      ACCOUNT_ITEMS.map((item) => linkItem(h, isCollapsed, item)),
    ),
    footerIcons: isCollapsed
      ? h.span.class(sx(styles.railFooter)).children(collapseToggle)
      : collapseToggle,
    children: [
      section(
        h,
        "Menu",
        isCollapsed,
        MENU_ITEMS.map((item) => linkItem(h, isCollapsed, item)),
      ),
      Divider(h, {}),
      section(
        h,
        "Workspaces",
        isCollapsed,
        WORKSPACES.map((workspace) =>
          isCollapsed
            ? workspaceRailItem(h, model, workspace)
            : workspaceItem(h, model, workspace),
        ),
      ),
    ],
  }).attr("id", "shell-side-nav-rail");
};

const resizeHandle = (h: Html.H<Message>, model: Model) =>
  h.div
    .class(sx(focusOutlineStyles.focusVisible, styles.resizeHandle))
    .attr("role", "separator")
    .attr("tabindex", "0")
    .attr("aria-label", "Resize sidebar")
    .attr("aria-controls", "shell-side-nav-rail")
    .attr("aria-orientation", "vertical")
    .attr("aria-valuenow", String(model.navWidth))
    .attr("aria-valuemin", String(NAV_WIDTH.min))
    .attr("aria-valuemax", String(NAV_WIDTH.max))
    .onMount(
      ResizeNav().pipe(Mount.map((width) => Message.ResizedNav({ width }))),
    )
    .children(h.span.class(sx(styles.resizeLine, styles.resizeLineShown)));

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
 * are placeholder cards. The nav collapses to an icon rail and resizes by its
 * edge; each conversation's options menu shows a demo toast, and its
 * Delete asks to confirm first.
 */
export const ShellSideNav = Html.component({
  name: "ShellSideNav",
  model: Model,
  message: ShellSideNavMessage,
}).make({
  init: () => ({
    isNavCollapsed: false,
    navWidth: NAV_WIDTH.default,
    closedWorkspaces: [],
    optionsOpenFor: null,
    flyoutOpenFor: null,
    confirmingDelete: null,
  }),
  update: {
    PressedCollapseToggle: ($) =>
      $.evolve({
        isNavCollapsed: (isCollapsed) => !isCollapsed,
        flyoutOpenFor: () => null,
      }),
    ResizedNav: ($, { width }) =>
      $.evolve({ navWidth: () => clampWidth(width) }),
    PressedWorkspace: ($, { name }) =>
      $.evolve({
        closedWorkspaces: (closed) =>
          closed.includes(name)
            ? closed.filter((other) => other !== name)
            : [...closed, name],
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
    RequestedFlyoutOpen: ($, { name }) =>
      $.evolve({ flyoutOpenFor: () => name }),
    RequestedFlyoutClose: ($) => $.evolve({ flyoutOpenFor: () => null }),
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
    h.div.class(sx(styles.shell)).children(
      h.div
        .class(sx(styles.navPanel))
        .children(
          sideNav(h, model),
          model.isNavCollapsed ? null : resizeHandle(h, model),
        ),
      h.div
        .class(sx(styles.main))
        .attr("role", "main")
        .children(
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
        ),
    ),
});
