import type {
  AppShellVariant,
  AppShellProps as PortAppShellProps,
} from "#astryx-effect/AppShell.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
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
  readonly sideNav?: Node | undefined;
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

/** A side nav of two rows, the first selected. */
const sideNav = (): Node => ({
  component: "SideNav",
  props: {},
  children: ["Inbox", "Archive"].map((label, index) => ({
    component: "SideNavItem",
    props: { label, href: `#${label}`, isSelected: index === 0 },
    children: [],
  })),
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
];
