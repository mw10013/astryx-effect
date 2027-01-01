// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNav`, ported from Astryx 0.7.35 `SideNav/SideNav.tsx` to an
 * Effect UI view function: a 260px `navigation` landmark named "Side
 * navigation", with `header` and `topContent` above the items, the items in
 * a region that scrolls on its own, and `footer` and `footerIcons` below
 * them. Its styles are copied, since Astryx keeps them private. Draw its rows
 * with `SideNavItem`, `SideNavHeading` and `SideNavSection`.
 *
 * `collapsible` narrows the nav to an icon rail, with a collapse button first
 * in the footer's icon row. Astryx hands the collapsed state to the rows
 * through React context; here the root carries `data-collapsed` on
 * `sideNavMarker`, and the rows draw their rail look from it in CSS: icons
 * alone, rows without an icon hidden, nested rows hidden, section headers
 * visually hidden. Each top-level `SideNavItem` takes the state as
 * `isNavCollapsed` too, to show its label in a tooltip, or its children in a
 * flyout. `resizable` puts a drag handle on the nav's end edge, which follows
 * the pointer and the arrow keys, Home and End. Both are controlled: the model
 * holds the collapsed state and the width.
 *
 * Below its breakpoint an `AppShell` draws the nav in pieces, which Astryx
 * names through React context and the shell names here in `renderMode`:
 * `topbar`, the header and footer icons in a row for the phone bar;
 * `drawer-header`, the header alone, for the drawer's header; and
 * `drawer-content`, the top content, items and footer without the nav's
 * frame, for the drawer's body.
 *
 * Left out: without `resizable` its focus moves. The
 * caller sets the size on each button in `footerIcons`.
 */

import {
  durationVars,
  easeVars,
  focusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { ResizeHandle } from "./ResizeHandle.ts";
import { sideNavMarker } from "./sideNavMarker.stylex.ts";

// Copied from Astryx 0.7.35 `SideNav/SideNav.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    width: 260,
    transitionProperty: "width",
    transitionDuration: {
      default: `calc(${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor})`,
      ":has(~ [data-resizing])": "0s",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundColor: "inherit",
    boxSizing: "border-box",
    overflow: "hidden",
  },
  rootCollapsed: {
    width: spacingVars["--spacing-12"],
  },
  stickyTop: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    position: "sticky",
    top: 0,
    zIndex: 1,
    backgroundColor: "inherit",
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    gap: spacingVars["--spacing-2"],
  },
  stickyTopCollapsed: {
    alignItems: "center",
  },
  topContent: {},
  scrollable: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    paddingInline: spacingVars["--spacing-2"],
  },
  scrollableCollapsed: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  scrollableNoTop: {
    paddingBlockStart: spacingVars["--spacing-2"],
  },
  scrollableWithTop: {
    paddingBlockStart: spacingVars["--spacing-1"],
  },
  scrollableNoBottom: {
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  scrollableWithBottom: {
    paddingBlockEnd: spacingVars["--spacing-1"],
  },
  stickyBottom: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    marginTop: "auto",
    position: "sticky",
    bottom: 0,
    backgroundColor: "inherit",
    gap: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    paddingBlockStart: spacingVars["--spacing-1"],
    paddingBlockEnd: spacingVars["--spacing-2"],
  },
  footerRow: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  footerRowCollapsed: {
    flexDirection: "column-reverse",
  },
  stickyBottomCollapsed: {
    paddingBlockStart: 0,
    alignItems: "center",
  },
  resizableContainer: {
    position: "relative",
    display: "flex",
    flexShrink: 0,
    height: "100%",
    overflow: "clip",
  },
  resizableHandle: {
    outlineOffset: {
      default: "0",
      ":focus-visible": `calc(0px - ${focusVars["--focus-outline-width"]})`,
    },
  },
  drawerFooter: {
    display: "flex",
    flexDirection: "column",
    marginBlockStart: "auto",
    gap: spacingVars["--spacing-2"],
    paddingBlockStart: spacingVars["--spacing-2"],
  },
  drawerFooterIcons: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  topbar: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 48,
    width: "100%",
    backgroundColor: "inherit",
    boxSizing: "border-box",
    overflow: "hidden",
  },
  topbarIcons: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    marginInlineStart: "auto",
  },
  // The pieces the drawer places draw no box of their own.
  piece: { display: "contents" },
});

const dynamicStyles = stylex.create({
  width: (width: string) => ({ width }),
});

// Copied from Astryx 0.7.35 `SideNav/SideNavCollapseButton.tsx`.
const collapseButtonStyles = stylex.create({
  chevronMirror: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronCollapsed: {
    transform: "rotate(180deg)",
  },
  // Astryx's `rtlStyles.mirror`.
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

const controlName = (control: Element) =>
  control.getAttribute("aria-label") ?? control.textContent;

const KeepFocus = Mount.makeStream(
  "SideNav.KeepFocus",
  { args: { collapsed: Schema.Boolean } },
  (nav: HTMLElement, args, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function* () {
        let { collapsed } = args;
        const around = nav.parentElement;
        const { activeElement } = nav.ownerDocument;
        // Focus can reach a server-drawn nav before this mount starts.
        let held =
          around?.contains(activeElement) === true
            ? (activeElement as HTMLElement)
            : null;
        const isShown = (element: HTMLElement) =>
          element.isConnected && element.checkVisibility();
        const onFocusIn = (event: Event) => {
          held = event.target as HTMLElement;
        };
        const onFocusOut = (event: FocusEvent) => {
          const left = event.target as HTMLElement;
          if (event.relatedTarget !== null) {
            held = null;
            return;
          }
          // The browser can report this while it is still removing `left`, and
          // a collapse has marked the nav by the time the microtask runs.
          queueMicrotask(() => {
            const byCollapse =
              Object.hasOwn(nav.dataset, "collapsed") && !isShown(left);
            if (held === left && !byCollapse) held = null;
          });
        };
        const moveFocus = () => {
          const lost = held;
          const { activeElement, body } = nav.ownerDocument;
          if (
            lost === null ||
            isShown(lost) ||
            (activeElement !== body && activeElement !== lost)
          ) {
            return;
          }
          const shown = [
            ...nav.querySelectorAll<HTMLElement>("a[href], button, [tabindex]"),
          ].filter(isShown);
          const sameName = shown.find(
            (it) => controlName(it) === controlName(lost),
          );
          const collapseButton = nav.querySelector<HTMLElement>(
            `[aria-controls="${CSS.escape(nav.id)}"]`,
          );
          const firstRow = shown.find(
            (it) => it.closest(".astryx-side-nav-item") !== null,
          );
          const target = sameName ?? collapseButton ?? firstRow;
          target?.focus();
        };

        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const listening = new AbortController();
            const { signal } = listening;
            around?.addEventListener("focusin", onFocusIn, { signal });
            around?.addEventListener("focusout", onFocusOut, { signal });
            return listening;
          }),
          (listening) =>
            Effect.sync(() => {
              listening.abort();
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const collapses = next.collapsed && !collapsed;
            ({ collapsed } = next);
            if (collapses) moveFocus();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/**
 * Where an `AppShell` draws the nav: `default`, the whole nav; `topbar`, the
 * phone bar's header and footer icons; `drawer-header`, the drawer's header;
 * `drawer-content`, the drawer's body. Astryx's `SideNavRenderMode`, with its
 * `drawer` split in two, since the shell draws the drawer around them.
 */
export type SideNavRenderMode =
  | "default"
  | "topbar"
  | "drawer-header"
  | "drawer-content";

export interface SideNavProps<M, R = never> {
  /** The items, in the region that scrolls. */
  readonly children?: View.Input<M, R>;
  /** Above the items, such as a product name. */
  readonly header?: View.Input<M, R>;
  /** Below the header, such as a create button. */
  readonly topContent?: View.Input<M, R>;
  /** Below the items, above the icon row. */
  readonly footer?: View.Input<M, R>;
  /** A row of icon buttons at the bottom. */
  readonly footerIcons?: View.Input<M, R>;
  /** Narrows the nav to an icon rail, the model holding the state. */
  readonly collapsible?: SideNavCollapsible<M> | undefined;
  /** A drag handle on the nav's end edge, the model holding the width. */
  readonly resizable?: SideNavResizable<M> | undefined;
  /** StyleX styles merged after the nav's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
  /** The piece of the nav to draw, which an `AppShell` names; `default`. */
  readonly renderMode?: SideNavRenderMode | undefined;
}

/** Astryx's controlled `collapsible`. */
export interface SideNavCollapsible<M> {
  readonly isCollapsed: boolean;
  /** The message the collapse button sends with the state it asks for. */
  readonly onCollapsedChange: (isCollapsed: boolean) => M;
  /** Draws the collapse button first in the footer's icon row. Default true. */
  readonly hasButton?: boolean | undefined;
}

/**
 * Astryx's `resizable`, controlled: `width` stands in for its `defaultWidth`
 * and saved width.
 */
export interface SideNavResizable<M> {
  /** Pixels, while expanded. */
  readonly width: number;
  /** Default 180. */
  readonly minWidth?: number | undefined;
  /** Default 480. */
  readonly maxWidth?: number | undefined;
  /** The message a drag or key sends with the next width, in range. */
  readonly onWidthChange: (width: number) => M;
  /** Sent on release or a keyboard resize. Store the width here if it should survive reload. */
  readonly onWidthCommit?: ((width: number) => M) | undefined;
}

export const SideNavOmittedProps = {
  handleRef: {
    rule: "react-runtime",
    reason: "A deprecated React ref to the collapse state.",
  },
} satisfies OmittedProps;

/**
 * A side navigation landmark with Astryx's look. Returns the `<nav>`'s
 * builder with every region drawn, or with `resizable` the `div` that holds
 * it and its handle; chain attributes on it, not children.
 */
export const SideNav = <M, R = never>(
  h: Html.H<M>,
  props: SideNavProps<M, R>,
) => {
  const collapsible = props.collapsible;
  const resizable = props.resizable;
  const isCollapsed = collapsible?.isCollapsed === true;
  const hasCollapseButton =
    collapsible !== undefined && collapsible.hasButton !== false;
  const hasTopContent = isRenderable(props.topContent);
  const hasFooterIcons = isRenderable(props.footerIcons);
  const hasStickyTop = isRenderable(props.header) || hasTopContent;
  const hasStickyBottom = isRenderable(props.footer) || hasFooterIcons;
  const piece = () => withStyleX(elementOf(h, "div"), [styles.piece]);
  switch (props.renderMode) {
    case "topbar": {
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "side-nav", { mode: "topbar" }),
        [styles.topbar, props.xstyle],
      ).children(
        props.header,
        withStyleX(elementOf(h, "div"), [styles.topbarIcons]).children(
          props.footerIcons,
        ),
      );
    }
    case "drawer-header": {
      return piece().children(props.header);
    }
    case "drawer-content": {
      return piece().children(
        props.topContent,
        props.children,
        hasStickyBottom
          ? withStyleX(elementOf(h, "div"), [styles.drawerFooter]).children(
              props.footer,
              hasFooterIcons
                ? withStyleX(elementOf(h, "div"), [
                    styles.drawerFooterIcons,
                  ]).children(props.footerIcons)
                : null,
            )
          : null,
      );
    }
    case "default":
    case undefined: {
      break;
    }
  }
  const navId = h.id("side-nav");
  const collapseButton = (onCollapsedChange: (isCollapsed: boolean) => M) =>
    IconButton(h, {
      label: isCollapsed ? "Expand sidebar" : "Collapse sidebar",
      variant: "ghost",
      size: "sm",
      icon: withStyleX(elementOf(h, "span"), [
        collapseButtonStyles.chevronMirror,
        collapseButtonStyles.mirror,
      ]).children(
        Icon(h, {
          icon: "chevronLeft",
          xstyle: [
            collapseButtonStyles.chevron,
            isCollapsed && collapseButtonStyles.chevronCollapsed,
          ],
          size: "sm",
        }),
      ),
      onPress: onCollapsedChange(!isCollapsed),
    })
      .attr("aria-expanded", isCollapsed ? "false" : "true")
      .attr("aria-controls", navId);
  const nav = withStyleX(withThemeProps(elementOf(h, "nav"), "side-nav", {}), [
    sideNavMarker,
    styles.root,
    isCollapsed && styles.rootCollapsed,
    !isCollapsed &&
      resizable !== undefined &&
      dynamicStyles.width(`${String(resizable.width)}px`),
    props.xstyle,
  ])
    .attr("role", "navigation")
    .attr("aria-label", "Side navigation")
    .attr("id", navId)
    .attr("data-collapsed", isCollapsed ? "" : undefined)
    .children(
      hasStickyTop
        ? withStyleX(elementOf(h, "div"), [
            styles.stickyTop,
            isCollapsed && styles.stickyTopCollapsed,
          ]).children(
            props.header,
            hasTopContent
              ? withStyleX(elementOf(h, "div"), [styles.topContent]).children(
                  props.topContent,
                )
              : null,
          )
        : null,
      withStyleX(elementOf(h, "div"), [
        styles.scrollable,
        isCollapsed && styles.scrollableCollapsed,
        hasStickyTop ? styles.scrollableWithTop : styles.scrollableNoTop,
        hasStickyBottom
          ? styles.scrollableWithBottom
          : styles.scrollableNoBottom,
      ]).children(props.children),
      hasStickyBottom || hasCollapseButton
        ? withStyleX(elementOf(h, "div"), [
            styles.stickyBottom,
            isCollapsed && styles.stickyBottomCollapsed,
          ]).children(
            props.footer,
            hasFooterIcons || hasCollapseButton
              ? withStyleX(elementOf(h, "div"), [
                  styles.footerRow,
                  isCollapsed && styles.footerRowCollapsed,
                ]).children(
                  hasCollapseButton
                    ? collapseButton(collapsible.onCollapsedChange)
                    : null,
                  props.footerIcons,
                )
              : null,
          )
        : null,
    );
  if (resizable === undefined) return nav;
  return withStyleX(elementOf(h, "div"), [styles.resizableContainer]).children(
    nav.onMount(KeepFocus({ collapsed: isCollapsed })),
    isCollapsed
      ? null
      : ResizeHandle(h, {
          label: "Resize sidebar",
          "aria-controls": navId,
          position: "overlay",
          pillPlacement: "end",
          isAlwaysVisible: false,
          xstyle: styles.resizableHandle,
          resizable: {
            size: resizable.width,
            minSize: resizable.minWidth ?? 180,
            maxSize: resizable.maxWidth ?? 480,
            collapsible: collapsible !== undefined,
            collapsedSize: 160,
          },
          onEmit: {
            Resized: ({ size }) => resizable.onWidthChange(size),
            Committed: ({ size }) => resizable.onWidthCommit?.(size),
            Toggled: ({ collapsed }) =>
              collapsible?.onCollapsedChange(collapsed),
          },
        }),
  );
};
