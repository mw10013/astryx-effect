// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AppShell`: the look of Astryx 0.7.23 `AppShell/AppShell.tsx` on
 * this folder's `Layout`, `LayoutHeader` and `LayoutContent`, and on the kit's
 * `Drawer` for the phone navigation.
 *
 * Below 768px the side nav and the top nav's items move to the drawer, whose
 * behavior is the kit's, as `effect/ui/kit/Drawer` documents it. The app holds
 * whether it is open in `mobileNav`, and closes it when it navigates. The
 * shell holds only whether the width is a phone's, so the server draws the
 * wide layout, and CSS hides its navigation on a phone until the page's script
 * reads the width.
 *
 * `sideNav` and `topNav` are functions of the piece to draw, which Astryx's
 * shell hands its navs through React context.
 *
 * Left out: the breakpoint, the toggle's placement and custom drawer content;
 * the menu button inside the top nav's landmark, where Astryx's `TopNav`
 * draws it, rather than after it; the swipe's mirroring under right-to-left;
 * the side nav's rail motion; main as a keyboard stop while its content
 * overflows.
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

import { layerStructureReset } from "./Dialog.ts";
import { Divider } from "./Divider.ts";
import type { DrawerParts } from "./Drawer.ts";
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

/** A Router takes the link's hash change from the browser, and its focus move. */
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
  content: { display: "flex", flexDirection: "column", height: "100%" },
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
  nav: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    touchAction: "pan-y pinch-zoom",
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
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

/** The kit `Drawer`'s `open`, and its requests to change it. */
export interface AppShellMobileNav<M> {
  readonly props: Pick<KitDrawer.DrawerProps, "open">;
  readonly onEmit: Pick<
    View.Child.EmitHandlers<KitDrawer.DrawerEvents, M>,
    "RequestedOpen" | "RequestedClose"
  >;
}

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
  /**
   * The drawer that holds the navigation below 768px, the model holding
   * `open`. Without it the wide layout is drawn at every width.
   */
  readonly mobileNav?: AppShellMobileNav<M> | undefined;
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

export const AppShellOmittedProps = {} satisfies OmittedProps;

export type { TopNavRenderMode } from "./TopNav.ts";

/** Astryx's default `md` point, below which the side nav moves to a drawer. */
const MOBILE_QUERY = "(width < 768px)";

const AppShellMessage = UiSchema.TaggedEnum({
  ChangedAppShellWidth: { isMobile: Schema.Boolean },
});

/** Whether the width is a phone's. */
const PhoneWidth = Html.component({
  name: "AstryxAppShell",
  model: Schema.Struct({ isMobile: Schema.Boolean }),
  message: AppShellMessage,
  restore: false,
}).make({
  init: () => ({ isMobile: false }),
  update: ($, { isMobile }) => $.evolve({ isMobile }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(MOBILE_QUERY, (isMobile) =>
      AppShellMessage.ChangedAppShellWidth({ isMobile }),
    ),
  ],
  parts: (_, model) => model,
});

/**
 * The page's frame: a skip link, the `banner` and `topNav` slots in a
 * `banner` landmark, the `sideNav` slot beside the content, and `children` in
 * the `main` region.
 */
export const AppShell = <M, R = never>(
  h: Html.H<M>,
  props: AppShellProps<M, R>,
) => {
  const { mobileNav } = props;
  return mobileNav === undefined
    ? drawShell(h, props, false, undefined)
    : PhoneWidth(h, {
        view: ({ isMobile }) =>
          KitDrawer.Drawer(h, {
            props: {
              open: isMobile && mobileNav.props.open,
              swipeDirection: "right",
            },
            onEmit: {
              ...mobileNav.onEmit,
              Settled: () => undefined,
              Snapped: () => undefined,
            },
            view: (drawer) => drawShell(h, props, isMobile, drawer),
          }),
      });
};

const drawShell = <M, R>(
  h: Html.H<M>,
  props: AppShellProps<M, R>,
  isMobile: boolean,
  nav: DrawerParts | undefined,
) => {
  const variant = props.variant ?? "elevated";
  const height = props.height ?? "fill";
  const isAuto = height === "auto";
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
            topNavTakesBar &&
              nav !== undefined &&
              mobileBarStyles.unreadRegions,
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
                        elementOf(h, "div"),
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
            nav !== undefined && styles.sideNavBelowPoint,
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
                .content(withStyleX(elementOf(h, "div"), drawerStyles.content))
                .children(
                  withStyleX(elementOf(h, "div"), drawerStyles.header).children(
                    typeof props.topNav === "function"
                      ? props.topNav("drawer-header")
                      : sideNav?.("drawer-header"),
                    IconButton(h, {
                      label: "Close navigation",
                      variant: "ghost",
                      icon: Icon(h, { icon: "close", size: "sm" }),
                      element: nav.close(elementOf(h, "button")),
                      xstyle: styles.drawerClose,
                    }),
                  ),
                  withStyleX(elementOf(h, "nav"), drawerStyles.nav)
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
              nav !== undefined && styles.sideNavStickyBelowPoint,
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
