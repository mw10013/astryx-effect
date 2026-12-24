// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AppShell`, ported from Astryx 0.7.23 `AppShell/AppShell.tsx` to
 * an Effect UI view function, drawn on this folder's `Layout`,
 * `LayoutHeader` and `LayoutContent`, as Astryx's is on its own. The styles
 * are copied from that file, which keeps them private; the focus ring and the
 * padding reset are Astryx's exported ones.
 *
 * The shell is a skip link, a `banner` landmark holding the `banner` slot
 * and the `topNav` slot, the `sideNav` slot in the layout's start panel, and
 * the content in a `main` region, which the skip link focuses, as Astryx's
 * click handler does: Chromium follows the link but leaves focus on it.
 * Main's id is the view's own, so a shell nested in another's main, as a
 * template previewed on the docs site, does not repeat it.
 *
 * The `sideNav` slot is a function of the piece of the side nav to draw, a
 * `SideNav`'s `renderMode`, which Astryx's shell hands its side nav through
 * React context: `default` in the layout's start panel, and below the point
 * `topbar` in the phone bar, `drawer-header` and `drawer-content` in the
 * drawer.
 *
 * The `topNav` slot, given as a function, is a function of the piece of the
 * top nav to draw, a `TopNav`'s `renderMode`, which Astryx's shell hands its
 * `TopNav` through React context: `default` in the header, and below the
 * point `mobile-bar` in the header, `drawer-header` and `drawer-content` in
 * the drawer. A function that has nothing for the drawer returns nothing for
 * those two.
 *
 * Below Astryx's default `md` point, 768px, the side nav and the top nav's
 * items leave the layout for a drawer, the kit's `Drawer`, as
 * `effect/ui/kit/Drawer` documents it: modal, with focus held inside, closed
 * by Escape, a press on the backdrop, its close button or a touch swipe toward
 * its edge, and focus back on the toggle. The kit's `content` part holds all
 * that the drawer draws, so a mouse or pen drag selects text, as in Astryx, and
 * never swipes. A menu button at the inline end opens
 * it, after the top nav's phone bar, as Astryx's `TopNav` draws the button in
 * its bar, or, with no top nav, in a bar of its own above main beside the
 * side nav's header and footer icons. It shows only while the drawer has
 * something to hold. The drawer, 320px wide and at most 85% of the viewport,
 * slides in from that end, as Astryx's `side: 'auto'` puts it beside its
 * toggle. It holds the top nav's heading, or with no top nav function the
 * side nav's header, beside its close button, and below them the top nav's
 * items, a divider, and the side nav's items and footer. Picking a row
 * closes it: a click on a link, or on a side nav row that is not a
 * disclosure, except a modified click on a link, as Astryx's
 * `useCloseMobileDrawerOnActivate` rules. The shell holds the width and the
 * open state in its own Model, so the server draws the wide layout, and a
 * phone hides the inline side nav and the full top bar's start and center
 * items in CSS until the page's script reads the width, as Astryx's unread
 * layout does. Main keeps its place in the tree across the point, in a
 * wrapper that draws no box outside the elevated desktop layout and the
 * phone bar, so the page's components keep their state. Above the point the
 * layout is unchanged.
 *
 * A top nav given as content is drawn as it is at every width, with no menu
 * button, as Astryx draws a top nav that is not its `TopNav`.
 *
 * Left out: the `mobileNav` configuration (see `AppShellOmittedProps`); the
 * menu button inside the top nav's landmark, where Astryx's `TopNav` draws
 * it, rather than after it; the swipe's direction in a right-to-left page,
 * which stays rightward; the side nav's rail motion, which a collapsible
 * `SideNav` reads from the shell; main as a keyboard stop, with its own focus
 * ring, while its content overflows.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Divider } from "./Divider.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Layout, LayoutContent, LayoutHeader, LayoutPanel } from "./Layout.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import type { SideNavRenderMode } from "./SideNav.ts";
import type { TopNavRenderMode } from "./TopNav.ts";

export type AppShellVariant = "wash" | "surface" | "section" | "elevated";
export type AppShellHeight = "fill" | "auto";

const FocusMainOnClick = Mount.makeStream(
  "AppShell.FocusMainOnClick",
  { args: { mainId: Schema.String } },
  (link: HTMLAnchorElement, { mainId }) =>
    Stream.fromEventListener(link, "click").pipe(
      Stream.tap(() =>
        Effect.sync(() => {
          link.ownerDocument
            .querySelector<HTMLElement>(`#${CSS.escape(mainId)}`)
            ?.focus();
        }),
      ),
      Stream.drain,
    ),
);

/**
 * Publishes the header's height to the layout, for the sticky side nav's
 * offset in `auto`, as Astryx's resize observer does on its shell.
 */
const PublishHeaderHeight = Mount.makeStream(
  "AppShell.PublishHeaderHeight",
  {},
  (header: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const observer = new ResizeObserver(() => {
            header.parentElement?.style.setProperty(
              "--_app-shell-header-height",
              `${String(header.getBoundingClientRect().height)}px`,
            );
          });
          observer.observe(header);
          return observer;
        }),
        (observer) =>
          Effect.sync(() => {
            observer.disconnect();
          }),
      ),
    ),
);

// Copied from Astryx 0.7.23 `AppShell/AppShell.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    position: "relative",
    overflow: "clip",
  },
  variantWash: { backgroundColor: colorVars["--color-background-body"] },
  variantSurface: { backgroundColor: colorVars["--color-background-surface"] },
  variantSection: { backgroundColor: colorVars["--color-background-surface"] },
  variantElevated: { backgroundColor: colorVars["--color-background-body"] },
  rootFill: { height: "100dvh" },
  rootAuto: { minHeight: "100dvh" },
  skipLink: {
    position: { default: "absolute", ":focus": "fixed" },
    width: { default: "1px", ":focus": "auto" },
    height: { default: "1px", ":focus": "auto" },
    paddingBlock: { default: 0, ":focus": spacingVars["--spacing-2"] },
    paddingInline: { default: 0, ":focus": spacingVars["--spacing-4"] },
    margin: { default: "-1px", ":focus": 0 },
    overflow: { default: "hidden", ":focus": "visible" },
    clipPath: { default: "inset(50%)", ":focus": "none" },
    whiteSpace: { default: "nowrap", ":focus": "normal" },
    borderWidth: 0,
    top: { default: 0, ":focus": spacingVars["--spacing-2"] },
    insetInlineStart: { default: 0, ":focus": spacingVars["--spacing-2"] },
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-accent"],
    zIndex: 9999,
    textDecoration: "none",
    fontWeight: fontWeightVars["--font-weight-semibold"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  mainFocusTarget: { outline: { default: null, ":focus": "none" } },
  contentBgSurface: {
    backgroundColor: colorVars["--color-background-surface"],
  },
  contentBgWash: { backgroundColor: colorVars["--color-background-body"] },
  contentBgTransparent: {
    backgroundColor: "transparent",
    isolation: "isolate",
  },
  elevatedBackdrop: {
    position: "absolute",
    inset: 0,
    backgroundColor: colorVars["--color-background-surface"],
    borderStartStartRadius: radiusVars["--radius-page"],
    pointerEvents: "none",
  },
  // Keeps main in place across the breakpoint; outside the elevated desktop
  // layout and the phone bar it draws no box.
  contentWrapper: { display: "contents" },
  mobileContentWrapper: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    height: "100%",
  },
  elevatedContentWrapper: {
    position: "relative",
    display: "flex",
    flex: 1,
    minHeight: 0,
    height: "100%",
  },
  navAreaWash: { backgroundColor: colorVars["--color-background-body"] },
  navAreaSurface: { backgroundColor: colorVars["--color-background-surface"] },
  banner: { flexShrink: 0 },
  headerSticky: { position: "sticky", top: 0, zIndex: 1 },
  headerSafeAreaTop: { paddingBlockStart: "env(safe-area-inset-top, 0px)" },
  headerSafeAreaSides: {
    paddingInlineStart: {
      default: "env(safe-area-inset-left, 0px)",
      ':is([dir="rtl"] *)': "env(safe-area-inset-right, 0px)",
    },
    paddingInlineEnd: {
      default: "env(safe-area-inset-right, 0px)",
      ':is([dir="rtl"] *)': "env(safe-area-inset-left, 0px)",
    },
  },
  mainSafeAreaEnd: {
    paddingBlockEnd:
      "calc(var(--container-padding-block-end, 0px) + env(safe-area-inset-bottom, 0px))",
  },
  sideNavSticky: {
    flexShrink: 0,
    overflow: "clip",
    position: "sticky",
    top: "var(--_app-shell-header-height, 0px)",
    height: "calc(100dvh - var(--_app-shell-header-height, 0px))",
    display: "flex",
    flexDirection: "column",
  },
  panelAutoFill: {
    flex: 1,
    overflow: "auto",
  },
  drawerClose: { marginInlineStart: "auto" },
  autoMobileTopBar: {
    display: "flex",
    alignItems: "center",
    height: spacingVars["--spacing-12"],
    paddingInline: spacingVars["--spacing-2"],
  },
  barStickyBelowHeader: { top: "var(--_app-shell-header-height, 0px)" },
  // Below the point the side nav is in the drawer, and its emptied panel stays
  // in the tree so main keeps its place. Until the page's script reads the
  // width, a phone shows the server's wide layout without its side nav.
  sideNavBelowPoint: {
    display: { default: null, "@media (width < 768px)": "none" },
  },
  sideNavStickyBelowPoint: {
    display: { default: "flex", "@media (width < 768px)": "none" },
  },
});

// Copied from Astryx 0.7.23 `TopNav/TopNav.tsx`, which draws the menu button in
// its phone bar's end region, a `--spacing-1` gap after the end content and
// inside the bar's `--spacing-2` padding. The shell draws it after the bar,
// over the bar's padding.
const mobileBarStyles = stylex.create({
  bar: { display: "flex", alignItems: "center" },
  start: { flex: "1 1 auto", minWidth: 0 },
  end: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    marginInlineStart: `calc(${spacingVars["--spacing-1"]} - ${spacingVars["--spacing-2"]})`,
    paddingInlineEnd: spacingVars["--spacing-2"],
  },
  // Until the shell reads the width, a phone shows the server's full bar
  // without its start and center items, as Astryx's unread rule does.
  unreadRegions: {
    "--_astryx-top-nav-region-display": {
      default: null,
      "@media (width < 768px)": "none",
    },
  },
  // Copied from Astryx 0.7.23 `TopNav/TopNav.tsx`: the line between the top
  // nav's items and the side nav's in the drawer.
  drawerDivider: {
    marginBlock: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.23 `MobileNav/MobileNav.tsx`, for the end side, with
// the kit's backdrop part for `::backdrop` and its starting and ending styles
// for `@starting-style` and the close.
const drawerStyles = stylex.create({
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: colorVars["--color-overlay"],
    opacity: {
      default: "calc(1 - var(--drawer-swipe-progress, 0))",
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0.01s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  drawer: {
    "--_mobile-nav-offscreen": {
      default: "100%",
      ':is([dir="rtl"] *)': "-100%",
    },
    position: "fixed",
    top: 0,
    bottom: 0,
    insetInlineEnd: 0,
    width: 320,
    maxWidth: "85vw",
    display: "flex",
    flexDirection: "column",
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    boxSizing: "border-box",
    overflow: "hidden",
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    outline: "none",
    transform: {
      default: "translateX(var(--drawer-swipe-movement-x, 0px))",
      ":is([data-starting-style], [data-ending-style])":
        "translateX(var(--_mobile-nav-offscreen))",
    },
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor} + ${reducedMotionTransform.settle})`,
      "@media (prefers-reduced-motion: reduce)": "0.01s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  kitContent: { display: "contents" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: spacingVars["--spacing-12"],
    paddingInline: spacingVars["--spacing-2"],
    flexShrink: 0,
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  content: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    touchAction: "pan-y pinch-zoom",
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.23 `Layer/layerStructureReset.stylex.ts`.
const layerStructureReset = stylex.create({
  reset: {
    "--step-connector-gap": "initial",
    "--_astryx-text-overflow-wrap": "initial",
  },
});

// Copied from Astryx 0.7.23 `Layout/layoutReset.ts`, which Astryx keeps
// private: what `overlayPaddingReset` leaves of the layout variables.
const resetBeyondOverlays = stylex.create({
  root: {
    "--layout-content-width": "initial",
    "--layout-alignment-width": "initial",
    "--_layout-flush-block-start": "initial",
    "--_layout-flush-block-end": "initial",
    "--container-max-height": "initial",
  },
});

const variantStyles = {
  wash: styles.variantWash,
  surface: styles.variantSurface,
  section: styles.variantSection,
  elevated: styles.variantElevated,
} as const satisfies Record<AppShellVariant, stylex.StyleXStyles>;

const navAreaStyles = {
  wash: styles.navAreaWash,
  surface: styles.navAreaSurface,
  section: undefined,
  elevated: styles.navAreaWash,
} as const satisfies Record<AppShellVariant, stylex.StyleXStyles | undefined>;

// The elevated content is the surface, except beside a top nav and a side nav,
// where the backdrop with the rounded corner draws it.
const contentAreaStyles = {
  wash: styles.contentBgWash,
  surface: styles.contentBgSurface,
  section: undefined,
  elevated: styles.contentBgSurface,
} as const satisfies Record<AppShellVariant, stylex.StyleXStyles | undefined>;

const isDrawn = (content: unknown) =>
  content !== undefined && content !== null && content !== false;

export interface AppShellProps<M, R = never> {
  /** The main content, in the `main` region. */
  readonly children?: View.Input<M, R>;
  /** The main region's padding, on the spacing scale; 0 by default. */
  readonly contentPadding?: SpacingStep | undefined;
  /**
   * The top navigation, inside the `banner` landmark. Given as a function of
   * its render mode, as Astryx's `TopNav` reads it, it is drawn as a phone
   * bar below the point, with the menu button after it, and its items go to
   * the drawer, above the side nav's; given as content, it is drawn as it is.
   */
  readonly topNav?:
    | View.Content<M, R>
    | ((renderMode: TopNavRenderMode) => View.Input<M, R>)
    | undefined;
  /**
   * The side navigation, typically a `SideNav`: the piece to draw, from the
   * shell's `renderMode`, in the start panel, the phone bar and the drawer.
   */
  readonly sideNav?:
    | ((renderMode: SideNavRenderMode) => View.Content<M, R>)
    | undefined;
  /** A system-wide announcement, above `topNav`. */
  readonly banner?: View.Content<M, R> | undefined;
  /**
   * `fill`, the default, fills the viewport and scrolls the content inside;
   * `auto` grows with the content, under a sticky header.
   */
  readonly height?: AppShellHeight | undefined;
  /** How the nav areas contrast with the content; `elevated` by default. */
  readonly variant?: AppShellVariant | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const AppShellOmittedProps = {
  mobileNav: {
    rule: "out-of-scope",
    reason:
      "The phone drawer's configuration: turning it off, its breakpoint, a controlled open state, the toggle's placement and custom drawer content. The shell draws Astryx's default, the side nav in a drawer below `md`, and holds its open state itself.",
  },
} satisfies OmittedProps;

export type { TopNavRenderMode } from "./TopNav.ts";

/** Astryx's default `md` point, below which the side nav moves to a drawer. */
const MOBILE_QUERY = "(width < 768px)";

/**
 * Whether a click in the drawer picks a row: a link, unless the click is
 * modified, or a side nav row that is not a disclosure, as Astryx's
 * `useCloseMobileDrawerOnActivate` closes after a drawer row's activation.
 */
const isPick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return false;
  const control = event.target.closest("a[href], button");
  if (control === null || control.hasAttribute("aria-disabled")) return false;
  if (control.matches("a[href]")) {
    const isModified =
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey;
    return !isModified || event.defaultPrevented;
  }
  return (
    !control.hasAttribute("aria-expanded") &&
    control.matches(
      ".astryx-side-nav-item, .astryx-side-nav-item > button:first-child",
    )
  );
};

const PickedRow = Mount.makeStream(
  "AppShell.PickedRow",
  {},
  (content: HTMLElement) =>
    Stream.fromEventListener<MouseEvent>(content, "click").pipe(
      Stream.filter(isPick),
    ),
);

const AppShellMessage = UiSchema.TaggedEnum({
  ChangedAppShellWidth: { isMobile: Schema.Boolean },
  RequestedOpenAppShellNav: {},
  RequestedCloseAppShellNav: {},
});

/**
 * The kit's `Drawer` with the shell's width and the drawer's open state in
 * its Model. It grants each request, and a width at or above the point
 * closes the drawer. Its parts are the kit's, with whether the width is a
 * phone's and `pickCloses`, which closes the drawer when a row is picked.
 */
const HeldNav = Html.component({
  name: "AstryxAppShell",
  model: Schema.Struct({ isMobile: Schema.Boolean, open: Schema.Boolean }),
  message: AppShellMessage,
  restore: false,
}).make({
  init: () => ({ isMobile: false, open: false }),
  update: {
    ChangedAppShellWidth: ($, { isMobile }) =>
      $.evolve({ isMobile, open: (open) => open && isMobile }),
    RequestedOpenAppShellNav: ($) => $.evolve({ open: true }),
    RequestedCloseAppShellNav: ($) => $.evolve({ open: false }),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(MOBILE_QUERY, (isMobile) =>
      AppShellMessage.ChangedAppShellWidth({ isMobile }),
    ),
  ],
  parts: (p, model) =>
    p.child(KitDrawer.Drawer, {
      props: { open: model.open, swipeDirection: "right" },
      onEmit: {
        RequestedOpen: () => AppShellMessage.RequestedOpenAppShellNav(),
        RequestedClose: () => AppShellMessage.RequestedCloseAppShellNav(),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      parts: (drawer) => ({
        ...drawer,
        isMobile: model.isMobile,
        pickCloses: p.part("nav", (b) =>
          b.onMount(
            PickedRow().pipe(
              Mount.map(() => AppShellMessage.RequestedCloseAppShellNav()),
            ),
          ),
        ),
      }),
    }),
});

type NavParts = Parameters<
  NonNullable<Parameters<typeof HeldNav>[1]["view"]>
>[0];

/**
 * The page's frame: a skip link, the `banner` and `topNav` slots in a
 * `banner` landmark, the `sideNav` slot beside the content, and `children` in
 * the `main` region. Below 768px the side nav moves into a drawer that a menu
 * button in the header opens.
 */
export const AppShell = <M, R = never>(
  h: Html.H<M>,
  props: AppShellProps<M, R>,
) =>
  props.sideNav === undefined && typeof props.topNav !== "function"
    ? drawShell(h, props, undefined)
    : HeldNav(h, { view: (nav) => drawShell(h, props, nav) });

const drawShell = <M, R>(
  h: Html.H<M>,
  props: AppShellProps<M, R>,
  nav: NavParts | undefined,
) => {
  const variant = props.variant ?? "elevated";
  const height = props.height ?? "fill";
  const isAuto = height === "auto";
  const isMobile = nav?.isMobile === true;
  const hasTopNav = isDrawn(props.topNav);
  const topNav =
    typeof props.topNav === "function"
      ? props.topNav(isMobile ? "mobile-bar" : "default")
      : props.topNav;
  const topNavTakesBar = typeof props.topNav === "function";
  const topNavItems =
    typeof props.topNav === "function" && isMobile
      ? props.topNav("drawer-content")
      : undefined;
  const hasTopNavItems = isDrawn(topNavItems);
  const hasBanner = isDrawn(props.banner);
  const sideNav = props.sideNav;
  const hasSideNav = sideNav !== undefined;
  const isElevatedCorner =
    variant === "elevated" && hasTopNav && hasSideNav && !isMobile;
  const mainId = h.id("app-shell-main");
  const navAreaStyle = navAreaStyles[variant];
  const headerAreaStyle =
    navAreaStyle ??
    (isAuto && variant === "section" ? styles.navAreaSurface : undefined);
  const hasDrawer = isMobile && (hasSideNav || hasTopNavItems);
  const toggle =
    nav !== undefined && hasDrawer
      ? IconButton(h, {
          label: "Open navigation",
          variant: "ghost",
          icon: Icon(h, { icon: "menu", size: "sm" }),
          element: nav.trigger(elementOf(h, "button")),
        }).attr("data-testid", "mobile-nav-toggle")
      : undefined;
  const header =
    hasTopNav || hasBanner
      ? withStyleX(
          withThemeProps(elementOf(h, "div"), "app-shell-header", { variant }),
          [
            headerAreaStyle,
            isAuto && styles.headerSticky,
            styles.headerSafeAreaTop,
            styles.headerSafeAreaSides,
            topNavTakesBar && mobileBarStyles.unreadRegions,
          ],
        )
          .attr("role", "banner")
          .onMount(PublishHeaderHeight())
          .children(
            LayoutHeader(
              h,
              { padding: 0, hasDivider: variant === "section" && hasTopNav },
              [
                hasBanner
                  ? withStyleX(elementOf(h, "div"), [
                      styles.banner,
                      navAreaStyle,
                    ]).children(props.banner)
                  : null,
                hasTopNav
                  ? typeof props.topNav === "function"
                    ? withStyleX(
                        elementOf(h, "div").key("app-shell-bar"),
                        mobileBarStyles.bar,
                      ).children(
                        withStyleX(
                          elementOf(h, "div"),
                          mobileBarStyles.start,
                        ).children(topNav),
                        toggle === undefined
                          ? null
                          : withStyleX(
                              elementOf(h, "div"),
                              mobileBarStyles.end,
                            ).children(toggle),
                      )
                    : props.topNav
                  : null,
              ],
            ),
          )
      : undefined;
  const mobileTopBar =
    toggle !== undefined && !hasTopNav
      ? withStyleX(
          withThemeProps(elementOf(h, "div"), "app-shell-header", { variant }),
          [
            headerAreaStyle,
            isAuto && styles.headerSticky,
            styles.headerSafeAreaSides,
            header === undefined && styles.headerSafeAreaTop,
            isAuto && header !== undefined && styles.barStickyBelowHeader,
          ],
        )
          .attr("role", header === undefined ? "banner" : undefined)
          .children(
            LayoutHeader(h, { padding: 0, hasDivider: variant === "section" }, [
              withStyleX(elementOf(h, "div"), styles.autoMobileTopBar)
                .attr("role", "navigation")
                .attr("aria-label", "Mobile navigation")
                .children(sideNav?.("topbar"), toggle),
            ]),
          )
      : undefined;
  const sideNavPanel = hasSideNav
    ? withThemeProps(
        LayoutPanel(h, {
          padding: 0,
          hasDivider: variant === "section",
          isScrollable: !isAuto,
          xstyle: [
            navAreaStyle,
            isAuto && (navAreaStyle ?? styles.navAreaSurface),
            isAuto && styles.panelAutoFill,
            styles.sideNavBelowPoint,
          ],
        }),
        "app-shell-sidenav",
        { variant },
      ).children(isMobile ? null : sideNav("default"))
    : undefined;
  const main = LayoutContent(h, {
    padding: props.contentPadding ?? 0,
    role: "main",
    isScrollable: !isAuto,
    xstyle: [
      isElevatedCorner
        ? styles.contentBgTransparent
        : contentAreaStyles[variant],
      styles.mainFocusTarget,
      styles.mainSafeAreaEnd,
    ],
  })
    .key("app-shell-main")
    .attr("id", mainId)
    .attr("tabindex", "-1")
    .children(props.children);
  const drawer =
    nav !== undefined && hasDrawer
      ? nav.portal(elementOf(h, "div"))?.children(
          nav.backdrop(withStyleX(elementOf(h, "div"), drawerStyles.backdrop)),
          nav
            .popup(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "mobile-nav-drawer", {
                  side: "end",
                }),
                [
                  layerTextReset.reset,
                  layerStructureReset.reset,
                  overlayPaddingReset.reset,
                  drawerStyles.drawer,
                ],
              ),
            )
            .attr("aria-label", "Navigation")
            .children(
              nav
                .content(
                  withStyleX(elementOf(h, "div"), drawerStyles.kitContent),
                )
                .children(
                  withStyleX(elementOf(h, "div"), drawerStyles.header).children(
                    typeof props.topNav === "function"
                      ? props.topNav("drawer-header")
                      : sideNav?.("drawer-header"),
                    IconButton(h, {
                      label: "Close navigation",
                      variant: "ghost",
                      icon: Icon(h, { icon: "close", size: "sm" }),
                      element: nav.close(
                        elementOf(h, "button").key("app-shell-drawer-close"),
                      ),
                      xstyle: styles.drawerClose,
                    }),
                  ),
                  nav
                    .pickCloses(
                      withStyleX(elementOf(h, "nav"), drawerStyles.content),
                    )
                    .attr("aria-label", "Navigation")
                    .children(
                      topNavItems,
                      hasTopNavItems && hasSideNav
                        ? Divider(h, { xstyle: mobileBarStyles.drawerDivider })
                        : null,
                      sideNav?.("drawer-content"),
                    ),
                ),
            ),
        )
      : undefined;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "app-shell", { variant }),
    [
      styles.root,
      overlayPaddingReset.reset,
      resetBeyondOverlays.root,
      variantStyles[variant],
      isAuto ? styles.rootAuto : styles.rootFill,
      props.xstyle,
    ],
  ).children(
    withStyleX(elementOf(h, "a"), [
      focusOutlineStyles.focusVisible,
      styles.skipLink,
    ])
      .attr("href", `#${mainId}`)
      .attr("data-testid", "skip-to-content")
      .onMount(FocusMainOnClick({ mainId }))
      .children("Skip to content"),
    Layout(h, {
      height,
      padding: 0,
      header,
      start:
        sideNavPanel !== undefined && isAuto
          ? withStyleX(elementOf(h, "div"), [
              styles.sideNavSticky,
              styles.sideNavStickyBelowPoint,
            ]).children(sideNavPanel)
          : sideNavPanel,
      content: withStyleX(
        elementOf(h, "div"),
        isElevatedCorner
          ? styles.elevatedContentWrapper
          : mobileTopBar === undefined
            ? styles.contentWrapper
            : styles.mobileContentWrapper,
      )
        .key("app-shell-content")
        .children(
          isElevatedCorner
            ? withStyleX(elementOf(h, "div"), [styles.elevatedBackdrop])
            : null,
          mobileTopBar,
          main,
        ),
    }),
    drawer,
  );
};
