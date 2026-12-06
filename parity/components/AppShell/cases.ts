import type {
  AppShellVariant,
  AppShellProps as PortAppShellProps,
} from "#astryx-effect/AppShell.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { hstack, text } from "#parity/shared/cases.ts";

/**
 * The shell's slots as nodes, which each host draws its own way. Each host
 * gives the shell `shellFrame` (`shell.ts`), a fixed height, so a case fits
 * its box where Astryx's shell fills the viewport.
 */
type AppShellProps = Omit<
  PortAppShellProps<never>,
  "children" | "topNav" | "banner" | "sideNav" | "xstyle"
> & {
  readonly topNav?: Node | undefined;
  readonly sideNav?: NodeOf<"SideNav"> | undefined;
  readonly banner?: Node | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly AppShell: {
      readonly props: AppShellProps;
      readonly children: readonly Child[];
    };
  }
}

/** Wide enough for Astryx's shell to lay out as it does above `md`. */
const SHELL_W = 720;

const APP_SHELL_VARIANTS = [
  "wash",
  "surface",
  "section",
  "elevated",
] as const satisfies readonly AppShellVariant[];

const appShell = (props: Partial<AppShellProps> = {}): Node => ({
  component: "AppShell",
  props: {
    contentPadding: 4,
    topNav: hstack(
      { padding: 2, gap: 2, vAlign: "center" },
      text("xnotes", { weight: "semibold" }),
    ),
    ...props,
  },
  children: [text("The panes go here.")],
});

/**
 * A phone's width, below Astryx's `md` point, so the side nav is in a drawer.
 * Without a top nav each shell draws its own bar with the menu button: Astryx
 * draws the button in a top nav only through its `TopNav`'s phone bar, so a
 * plain top nav has none.
 */
const PHONE_W = 375;

/** A side nav of two rows, the first selected. */
const sideNav = (
  props: NodeOf<"SideNav">["props"] = {},
): NodeOf<"SideNav"> => ({
  component: "SideNav",
  props,
  children: ["Inbox", "Archive"].map((label, index) => ({
    component: "SideNavItem",
    props: { label, href: `#${label}`, isSelected: index === 0 },
    children: [],
  })),
});

/**
 * A side nav with a heading, a footer and a footer icon: the phone bar holds
 * the heading and the icon, and the drawer the heading, rows and footer.
 */
const fullSideNav = () =>
  sideNav({
    header: {
      component: "SideNavHeading",
      props: { heading: "Acme" },
      children: [],
    },
    footer: "v1.0",
    footerIcons: {
      component: "IconButton",
      props: { label: "Settings", icon: "⋯", variant: "ghost", size: "sm" },
      children: [],
    },
  });

export const cases: readonly Case[] = [
  ...APP_SHELL_VARIANTS.map((variant) => ({
    id: `app-shell-side-nav-${variant}`,
    width: SHELL_W,
    node: appShell({ variant, sideNav: sideNav() }),
  })),
  {
    id: "app-shell-side-nav-only",
    width: SHELL_W,
    node: appShell({ topNav: undefined, sideNav: sideNav() }),
  },
  {
    id: "app-shell-side-nav-only-section",
    width: SHELL_W,
    node: appShell({
      variant: "section",
      topNav: undefined,
      sideNav: sideNav(),
    }),
  },
  ...(["elevated", "section"] as const).map((variant) => ({
    id: `app-shell-side-nav-auto-${variant}`,
    width: SHELL_W,
    node: appShell({ variant, height: "auto", sideNav: sideNav() }),
  })),
  ...APP_SHELL_VARIANTS.map((variant) => ({
    id: `app-shell-${variant}`,
    width: SHELL_W,
    node: appShell({ variant }),
  })),
  ...APP_SHELL_VARIANTS.map((variant) => ({
    id: `app-shell-banner-${variant}`,
    width: SHELL_W,
    node: appShell({
      variant,
      banner: text("Maintenance tonight at nine", { color: "secondary" }),
    }),
  })),
  {
    id: "app-shell-auto",
    width: SHELL_W,
    node: appShell({ height: "auto" }),
  },
  {
    id: "app-shell-content-padding-0",
    width: SHELL_W,
    node: appShell({ contentPadding: 0 }),
  },
  {
    id: "app-shell-no-top-nav",
    width: SHELL_W,
    node: appShell({ topNav: undefined }),
  },
  {
    id: "app-shell-phone",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ topNav: undefined, sideNav: sideNav() }),
  },
  {
    id: "app-shell-phone-drawer",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ topNav: undefined, sideNav: sideNav() }),
    state: {
      pseudo: "focus-visible",
      target: "Open navigation",
      key: "Enter",
      opensPopover: true,
    },
    expectedDiff: {
      reason:
        "the kit's Drawer focuses its close button as it opens, where Astryx's focuses the drawer, so the port draws that button's focus ring",
    },
  },
  {
    id: "app-shell-phone-drawer-item-focus",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ topNav: undefined, sideNav: sideNav() }),
    state: {
      pseudo: "focus-visible",
      target: "Open navigation",
      key: "Enter",
      opensPopover: true,
      focusInside: "Inbox",
    },
  },
  {
    id: "app-shell-phone-plain-top-nav",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ sideNav: sideNav() }),
  },
  {
    id: "app-shell-phone-top-nav",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({
      topNav: {
        component: "TopNav",
        props: {
          heading: {
            component: "TopNavHeading",
            props: { heading: "Acme" },
            children: [],
          },
        },
        children: [],
      },
      sideNav: sideNav(),
    }),
  },
  {
    id: "app-shell-phone-side-nav-bar",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ topNav: undefined, sideNav: fullSideNav() }),
  },
  {
    id: "app-shell-phone-side-nav-drawer",
    width: PHONE_W,
    viewport: PHONE_W,
    node: appShell({ topNav: undefined, sideNav: fullSideNav() }),
    state: {
      pseudo: "focus-visible",
      target: "Open navigation",
      key: "Enter",
      opensPopover: true,
      focusInside: "Inbox",
    },
  },
];
