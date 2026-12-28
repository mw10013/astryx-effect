// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The `header` and `footer` of a `DropdownMenu` and of a submenu, from Astryx
 * 0.7.35 `DropdownMenu/DropdownMenu.tsx`, `DropdownMenu/DropdownMenuSubMenu.tsx`
 * and `DropdownMenu/menuRegionStops.ts`. They sit beside the kit's popup, in
 * its positioner, since a `role="menu"` holds only rows; the surface around
 * them is then a dialog.
 *
 * The kit's `Menu` has no place for other controls: Tab closes it, a key
 * pressed in a submenu's positioner goes to its parent, and it takes focus back
 * whenever its highlighted row goes away. `WalkMenuRegions` keeps those from
 * the controls.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  type ElementOf,
  elementOf,
  isRenderable,
  withStyleX,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";

export interface MenuRegions<M, R = never> {
  /**
   * Content above the rows and outside the menu, such as a filter field. Tab
   * moves between its controls, the rows as one stop, and the footer's.
   */
  readonly header?: View.Input<M, R> | undefined;
  /** Content below the rows and outside the menu, such as a "Create" button. */
  readonly footer?: View.Input<M, R> | undefined;
}

export const hasMenuRegions = <M, R>(regions: MenuRegions<M, R>) =>
  isRenderable(regions.header) || isRenderable(regions.footer);

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`: `frame` is its
// `regionsFrame`, `menu` its `menuInFrame`.
const styles = stylex.create({
  frame: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    maxHeight: stylex.firstThatWorks(
      `min(300px, ${layerViewportInset.maxBlockSize})`,
      `min(300px, ${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  menu: {
    flexGrow: 1,
    flexShrink: 1,
    minBlockSize: 0,
  },
  region: {
    flexShrink: 0,
    padding: spacingVars["--spacing-1"],
  },
});

/** For the surface around the regions and the menu. */
export const menuFrameStyles = styles.frame;
/** For the menu between the regions, a tab stop that shows its focus. */
export const menuInFrameStyles = [styles.menu, focusOutlineStyles.focusVisible];

const FRAME = "data-menu-frame";
const REGION = "data-menu-region";
const LAYER = "[popover]";
const FOCUSABLE =
  'a[href],button,input:not([type="hidden"]),select,textarea,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';

const tabStopsIn = (region: Element) =>
  [...region.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (control) =>
      control.tabIndex >= 0 &&
      !control.matches(":disabled") &&
      control.closest("[inert]") === null &&
      control.checkVisibility({ visibilityProperty: true }),
  );

const listen = (frame: HTMLElement, signal: AbortSignal) => {
  const layer = frame.closest(LAYER);
  const menu = () => frame.querySelector<HTMLElement>(':scope > [role="menu"]');
  /** The region `node` is in, unless it is in a popup of the region's own. */
  const regionOf = (node: EventTarget | null) => {
    if (!(node instanceof Element) || node.closest(LAYER) !== layer)
      return null;
    const region = node.closest(`[${REGION}]`);
    return region?.parentElement === frame ? region : null;
  };
  const captured = { capture: true, signal };

  let isTyping = false;
  const onType = ({ target }: Event) => {
    isTyping = regionOf(target) !== null;
  };
  const onPointer = () => {
    isTyping = false;
  };
  window.addEventListener("keydown", onType, captured);
  window.addEventListener("input", onType, captured);
  window.addEventListener("pointerdown", onPointer, captured);
  window.addEventListener("pointermove", onPointer, captured);

  // The window hears a key before the kit's positioner, which closes on Tab.
  window.addEventListener(
    "keydown",
    (event) => {
      const { target } = event;
      const rows = menu();
      if (
        event.key !== "Tab" ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        rows === null ||
        !(target instanceof Element) ||
        target.closest(`[${FRAME}]`) !== frame ||
        !(rows.contains(target) || regionOf(target) !== null)
      )
        return;
      const stops = [...frame.children].flatMap((child) =>
        child === rows
          ? [rows]
          : child.hasAttribute(REGION)
            ? tabStopsIn(child)
            : [],
      );
      if (stops.length === 1) return;
      const at = stops.findIndex((stop) => stop.contains(target));
      const from = at === -1 ? stops.indexOf(rows) : at;
      const step = event.shiftKey ? -1 : 1;
      const next = stops[(from + step + stops.length) % stops.length];
      event.preventDefault();
      event.stopImmediatePropagation();
      isTyping = false;
      if (next === rows)
        (
          rows.querySelector<HTMLElement>('[role^="menuitem"][tabindex="0"]') ??
          rows
        ).focus();
      else next?.focus();
    },
    captured,
  );

  // The kit focuses the menu when the highlighted row goes away, as it does
  // when a field filters the rows, and a row that moves under a still pointer.
  frame.addEventListener(
    "focusin",
    ({ target, relatedTarget }) => {
      if (
        isTyping &&
        regionOf(relatedTarget) !== null &&
        target instanceof Node &&
        menu()?.contains(target) === true &&
        relatedTarget instanceof HTMLElement
      )
        relatedTarget.focus({ preventScroll: true });
    },
    { signal },
  );

  // A submenu that hover opened would close as the pointer leaves it.
  window.addEventListener(
    "mousemove",
    (event) => {
      if (
        regionOf(document.activeElement) !== null &&
        event.target instanceof Node &&
        layer?.contains(event.target) === false
      )
        event.stopPropagation();
    },
    captured,
  );

  // A submenu's own Escape handler is on its popup, and the document's is the
  // root menu's.
  frame.addEventListener(
    "keydown",
    (event) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing ||
        regionOf(event.target) === null
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      menu()?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    { signal },
  );

  // A press beside the controls keeps focus where it is.
  frame.addEventListener(
    "mousedown",
    (event) => {
      const region = regionOf(event.target);
      if (region === null || !(event.target instanceof Element)) return;
      const control = event.target.closest(FOCUSABLE);
      if (control === null || !region.contains(control)) event.preventDefault();
    },
    { signal },
  );
};

const WalkMenuRegions = Mount.makeStream(
  "Astryx.WalkMenuRegions",
  {},
  (frame: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const listening = new AbortController();
          listen(frame, listening.signal);
          return listening;
        }),
        (listening) =>
          Effect.sync(() => {
            listening.abort();
          }),
      ),
    ),
);

/**
 * `surface`, which takes `menuFrameStyles`, as a dialog around the header, the
 * kit's `popup` and the footer, named by the element `labelledBy` or "Menu".
 */
export const menuFrame = <M, R>(
  h: Html.H<M>,
  surface: ElementOf<M, "div">,
  regions: MenuRegions<M, R>,
  labelledBy: string | undefined,
  popup: View.Content<M>,
) => {
  const region = (content: View.Input<M, R>) =>
    isRenderable(content)
      ? withStyleX(elementOf(h, "div"), styles.region)
          .attr(REGION, "")
          // An event goes to the innermost handler, so this one keeps a key
          // from the menus around it.
          .on("keydown", () => undefined)
          .children(content)
      : null;
  return surface
    .attrs({
      role: "dialog",
      "aria-modal": "true",
      "aria-label": labelledBy === undefined ? "Menu" : undefined,
      "aria-labelledby": labelledBy,
      [FRAME]: "",
    })
    .onMount(WalkMenuRegions())
    .children(region(regions.header), popup, region(regions.footer));
};
