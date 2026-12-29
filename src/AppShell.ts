// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AppShell`: the look of Astryx 0.7.35 `AppShell/AppShell.tsx` on
 * this folder's `Layout`, `LayoutHeader` and `LayoutContent`, and on the kit's
 * `Drawer` for the phone navigation.
 *
 * Below the configured width the side nav and the top nav's items move to the drawer, whose
 * behavior is the kit's, as `effect/ui/kit/Drawer` documents it. The app holds
 * whether it is open in `mobileNav`, and closes it when it navigates. The
 * shell holds only whether the width is a phone's.
 *
 * `sideNav` and `topNav` are functions of the piece to draw, which Astryx's
 * shell hands its navs through React context.
 *
 * Left out: the menu button inside the top nav's landmark, where Astryx's `TopNav`
 * draws it, rather than after it; the swipe's mirroring under right-to-left;
 * the side nav's rail motion; main as a keyboard stop while its content
 * overflows.
 */

import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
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
import type { DrawerParts } from "./Drawer.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Layout, LayoutContent, LayoutHeader, LayoutPanel } from "./Layout.ts";
import { type MobileNavLookProps, mobileNavPanel } from "./MobileNav.ts";
import { MobileNavToggle } from "./MobileNavToggle.ts";
import { scopeOf } from "./scope.ts";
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

// Copied from Astryx 0.7.35 `AppShell/AppShell.tsx`.
const styles = stylex.create({
  hidden: { display: "none" },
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

// Copied from Astryx 0.7.35 `TopNav/TopNav.tsx`, which draws the menu button in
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
  // Copied from Astryx 0.7.35 `TopNav/TopNav.tsx`: the line between the top
  // nav's items and the side nav's in the drawer.
  drawerDivider: {
    marginBlock: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.35 `Layout/layoutReset.ts`, which Astryx keeps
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

const DEFAULT_WIDTHS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;
const themeWidths = (h: object) => {
  const { __adaptations: adaptations } = scopeOf(h).theme ?? {};
  return adaptations?.widthBreakpoints ?? DEFAULT_WIDTHS;
};
export type AppShellBreakpoint = keyof typeof DEFAULT_WIDTHS | number | "none";

export interface AppShellMobileNav<M, R = never> extends Pick<
  MobileNavLookProps<M, R>,
  "header" | "label" | "width" | "side"
> {
  /** The shell uses the phone layout strictly below this width. */
  readonly breakpoint?: AppShellBreakpoint | undefined;
  readonly defaultIsMobile?: boolean | undefined;
  readonly hasToggle?: boolean | undefined;
  /** Replaces the drawer body assembled from the navigation slots. */
  readonly content?: View.Input<M, R>;
  /** Place the kit toggle in the main region. Use hasToggle: false to suppress the default. */
  readonly renderMain?:
    | ((
        trigger: DrawerParts["trigger"],
        children: View.Input<M, R>,
      ) => View.Input<M, R>)
    | undefined;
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
   * The drawer that holds the navigation below its breakpoint, the app holding
   * `open`. Without it the wide layout is drawn at every width.
   */
  readonly mobileNav?: AppShellMobileNav<M, R> | false | undefined;
  /** Keeps the named navigation regions mounted while hiding them. */
  readonly hiddenRegions?: readonly ("topNav" | "sideNav")[] | undefined;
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

const AppShellMessage = UiSchema.TaggedEnum({
  ChangedAppShellWidth: { isMobile: Schema.Boolean },
});

const PhoneWidth = Html.component({
  name: "AstryxAppShell",
  props: Schema.Struct({
    query: Schema.String,
    defaultIsMobile: Schema.Boolean,
  }),
  model: Schema.Struct({ isMobile: Schema.Boolean }),
  message: AppShellMessage,
  restore: false,
}).make({
  init: ({ props }) => ({ isMobile: props.defaultIsMobile }),
  update: ($, { isMobile }) => $.evolve({ isMobile }),
  subscriptions: ({ props }) => [
    HtmlSubscription.onMediaQuery(props.query, (isMobile) =>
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
  if (
    mobileNav === undefined ||
    mobileNav === false ||
    mobileNav.breakpoint === "none"
  ) {
    return drawShell(h, props, false, undefined);
  }
  const point = mobileNav.breakpoint ?? "md";
  const width = typeof point === "number" ? point : themeWidths(h)[point];
  return PhoneWidth(h, {
    props: {
      query: `(width < ${String(width)}px)`,
      defaultIsMobile: mobileNav.defaultIsMobile === true,
    },
    view: ({ isMobile }) =>
      KitDrawer.Drawer(h, {
        props: {
          open: isMobile && mobileNav.props.open,
          swipeDirection: mobileNav.side === "start" ? "left" : "right",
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
  const hasTopNav = isRenderable(props.topNav);
  const hidesTopNav = props.hiddenRegions?.includes("topNav") === true;
  const hidesSideNav = props.hiddenRegions?.includes("sideNav") === true;
  const showsTopNav = hasTopNav && !hidesTopNav;
  const topNav =
    typeof props.topNav === "function"
      ? props.topNav(isMobile ? "mobile-bar" : "default")
      : props.topNav;
  const topNavTakesBar = typeof props.topNav === "function";
  const topNavItems =
    showsTopNav && typeof props.topNav === "function" && isMobile
      ? props.topNav("drawer-content")
      : undefined;
  const hasTopNavItems = isRenderable(topNavItems);
  const hasBanner = isRenderable(props.banner);
  const showsHeader = showsTopNav || hasBanner;
  const sideNav = props.sideNav;
  const hasSideNav = sideNav !== undefined;
  const showsSideNav = hasSideNav && !hidesSideNav;
  const isElevatedCorner =
    variant === "elevated" &&
    showsTopNav &&
    hasSideNav &&
    !hidesSideNav &&
    !isMobile;
  const mainId = h.id("app-shell-main");
  const navAreaStyle = navAreaStyles[variant];
  const headerAreaStyle =
    navAreaStyle ??
    (isAuto && variant === "section" ? styles.navAreaSurface : undefined);
  const mobileNav = props.mobileNav === false ? undefined : props.mobileNav;
  const usesDefaultWidth =
    mobileNav === undefined ||
    mobileNav.breakpoint === undefined ||
    mobileNav.breakpoint === "md";
  const defaultPhoneCss =
    usesDefaultWidth && themeWidths(h).md === DEFAULT_WIDTHS.md;
  const hasCustomDrawerContent = isRenderable(mobileNav?.content);
  const hasDrawer =
    isMobile && (showsSideNav || hasTopNavItems || hasCustomDrawerContent);
  const toggle =
    nav !== undefined && hasDrawer && mobileNav?.hasToggle !== false
      ? MobileNavToggle(h, { trigger: nav.trigger })
      : undefined;
  const header =
    hasTopNav || hasBanner
      ? withStyleX(
          withThemeProps(elementOf(h, "div"), "app-shell-header", { variant }),
          [
            headerAreaStyle,
            hidesTopNav && !hasBanner && styles.hidden,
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
              { padding: 0, hasDivider: variant === "section" && showsTopNav },
              [
                hasBanner
                  ? withStyleX(elementOf(h, "div"), [
                      styles.banner,
                      navAreaStyle,
                    ]).children(props.banner)
                  : null,
                hasTopNav
                  ? topNavTakesBar ||
                    (toggle !== undefined && hasCustomDrawerContent)
                    ? withStyleX(elementOf(h, "div").key("bar"), [
                        mobileBarStyles.bar,
                        hidesTopNav && styles.hidden,
                      ]).children(
                        withStyleX(
                          elementOf(h, "div"),
                          mobileBarStyles.start,
                        ).children(topNav),
                        toggle === undefined || !showsTopNav
                          ? null
                          : withStyleX(
                              elementOf(h, "div"),
                              mobileBarStyles.end,
                            ).children(toggle),
                      )
                    : withStyleX(elementOf(h, "div").key("bar"), [
                        hidesTopNav && styles.hidden,
                      ]).children(props.topNav)
                  : null,
              ],
            ),
          )
      : undefined;
  const mobileTopBar =
    toggle !== undefined && !showsTopNav
      ? withStyleX(
          withThemeProps(elementOf(h, "div"), "app-shell-header", { variant }),
          [
            headerAreaStyle,
            isAuto && styles.headerSticky,
            styles.headerSafeAreaSides,
            !showsHeader && styles.headerSafeAreaTop,
            isAuto && showsHeader && styles.barStickyBelowHeader,
          ],
        )
          .attr("role", showsHeader ? undefined : "banner")
          .children(
            LayoutHeader(h, { padding: 0, hasDivider: variant === "section" }, [
              withStyleX(elementOf(h, "div"), styles.autoMobileTopBar)
                .attr("role", "navigation")
                .attr("aria-label", "Mobile navigation")
                .children(showsSideNav ? sideNav("topbar") : null, toggle),
            ]),
          )
      : undefined;
  const sideNavPanel =
    hasSideNav && (!isMobile || defaultPhoneCss)
      ? withThemeProps(
          LayoutPanel(h, {
            padding: 0,
            hasDivider: variant === "section",
            isScrollable: !isAuto,
            xstyle: [
              navAreaStyle,
              isAuto && (navAreaStyle ?? styles.navAreaSurface),
              isAuto && styles.panelAutoFill,
              nav !== undefined && defaultPhoneCss && styles.sideNavBelowPoint,
              hidesSideNav && styles.hidden,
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
    .children(
      nav !== undefined && hasDrawer && mobileNav?.renderMain !== undefined
        ? mobileNav.renderMain(nav.trigger, props.children)
        : props.children,
    );
  const drawer =
    nav !== undefined && hasDrawer
      ? mobileNavPanel(
          h,
          nav,
          {
            header:
              mobileNav?.header ??
              (showsTopNav && typeof props.topNav === "function"
                ? props.topNav("drawer-header")
                : showsSideNav
                  ? sideNav("drawer-header")
                  : undefined),
            label:
              mobileNav?.label ??
              (typeof mobileNav?.header === "string"
                ? mobileNav.header
                : "Navigation"),
            side: mobileNav?.side,
            width: mobileNav?.width,
          },
          mobileNav?.content === undefined
            ? [
                topNavItems,
                hasTopNavItems && showsSideNav
                  ? Divider(h, { xstyle: mobileBarStyles.drawerDivider })
                  : null,
                showsSideNav ? sideNav("drawer-content") : null,
              ]
            : [mobileNav.content],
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
              nav !== undefined &&
                defaultPhoneCss &&
                styles.sideNavStickyBelowPoint,
              hidesSideNav && styles.hidden,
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
