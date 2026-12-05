// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AppShell`, ported from Astryx 0.7.18 `AppShell/AppShell.tsx` to
 * an Effect UI view function, drawn on this folder's `Layout`,
 * `LayoutHeader` and `LayoutContent`, as Astryx's is on its own. The styles
 * are copied from that file, which keeps them private; the focus ring and the
 * padding reset are Astryx's exported ones.
 *
 * The shell is a skip link, a `banner` landmark holding the `banner` slot
 * and the `topNav` slot, and the content in a `main` region, which the skip
 * link focuses, as Astryx's click handler does: Chromium follows the link
 * but leaves focus on it. Main's id is Astryx's fixed one, for the one shell
 * on a page.
 *
 * Left out: the side nav and the mobile nav drawer, with the breakpoint that
 * switches between them (see `AppShellOmittedProps`); the TopNav's phone bar
 * and the drawer's toggle, which a TopNav draws from the shell's mobile
 * context; main as a keyboard stop, with its own focus ring, while its
 * content overflows; the `display: contents` wrapper that keeps main in place
 * across breakpoints, which draws no box.
 */

import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Layout, LayoutContent, LayoutHeader } from "./Layout.ts";

export type AppShellVariant = "wash" | "surface" | "section" | "elevated";
export type AppShellHeight = "fill" | "auto";

/** Astryx's id for the first shell's main region, the skip link's target. */
const MAIN_CONTENT_ID = "astryx-app-shell-main";

const FocusMainOnClick = Mount.makeStream(
  "AppShell.FocusMainOnClick",
  {},
  (link: HTMLAnchorElement) =>
    Stream.fromEventListener(link, "click").pipe(
      Stream.tap(() =>
        Effect.sync(() => {
          link.ownerDocument
            .querySelector<HTMLElement>(`#${MAIN_CONTENT_ID}`)
            ?.focus();
        }),
      ),
      Stream.drain,
    ),
);

// Copied from Astryx 0.7.18 `AppShell/AppShell.tsx`.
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
});

// Copied from Astryx 0.7.18 `Layout/layoutReset.ts`, which Astryx keeps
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

// Without a side nav, the elevated content is the surface, as Astryx's is
// below the breakpoint or with one nav slot.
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
  /** The top navigation, inside the `banner` landmark. */
  readonly topNav?: View.Content<M, R> | undefined;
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
  sideNav: {
    rule: "out-of-scope",
    reason:
      "The side nav, inline beside the content and in the phone drawer below the breakpoint; the app has none, and `Layout` leaves out the start panel it sits in.",
  },
  mobileNav: {
    rule: "out-of-scope",
    reason:
      "The phone drawer of the nav slots, with its toggle, breakpoint and open state (Astryx's `useAppShellMobile`); the app's top nav wraps at phone width instead.",
  },
} satisfies OmittedProps;

/**
 * The page's frame: a skip link, the `banner` and `topNav` slots in a
 * `banner` landmark, and `children` in the `main` region. Returns the
 * root's builder with every region drawn; chain attributes on it, not
 * children.
 */
export const AppShell = <M, R = never>(
  h: Html.H<M>,
  props: AppShellProps<M, R>,
) => {
  const variant = props.variant ?? "elevated";
  const height = props.height ?? "fill";
  const isAuto = height === "auto";
  const hasTopNav = isDrawn(props.topNav);
  const hasBanner = isDrawn(props.banner);
  const navAreaStyle = navAreaStyles[variant];
  const headerAreaStyle =
    navAreaStyle ??
    (isAuto && variant === "section" ? styles.navAreaSurface : undefined);
  const header =
    hasTopNav || hasBanner
      ? withStyleX(
          withThemeProps(elementOf(h, "div"), "app-shell-header", { variant }),
          [
            headerAreaStyle,
            isAuto && styles.headerSticky,
            styles.headerSafeAreaTop,
            styles.headerSafeAreaSides,
          ],
        )
          .attr("role", "banner")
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
                hasTopNav ? props.topNav : null,
              ],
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
      .attr("href", `#${MAIN_CONTENT_ID}`)
      .attr("data-testid", "skip-to-content")
      .onMount(FocusMainOnClick())
      .children("Skip to content"),
    Layout(h, {
      height,
      padding: 0,
      header,
      content: LayoutContent(h, {
        padding: props.contentPadding ?? 0,
        role: "main",
        isScrollable: !isAuto,
        xstyle: [
          contentAreaStyles[variant],
          styles.mainFocusTarget,
          styles.mainSafeAreaEnd,
        ],
      })
        .attr("id", MAIN_CONTENT_ID)
        .attr("tabindex", "-1")
        .children(props.children),
    }),
  );
};
