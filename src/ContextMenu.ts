// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ContextMenu`, its look ported from Astryx 0.7.19
 * `ContextMenu/ContextMenu.tsx` and drawn on the kit's `ContextMenu`. The
 * rows are `menuRows.ts`'s, shared with `DropdownMenu`.
 *
 * The behavior props, `key`, `props` and `onEmit`, are the kit's, as
 * `effect/ui/kit/ContextMenu` documents them: the caller owns `open`, the
 * kit's `items` are the rows' labels, disabled and checked states, and the
 * kit opens the menu at the pointer on a right click or a long press, and
 * with the Menu key or Shift+F10. The look props keep Astryx's names:
 * `children` is the area that opens the menu, drawn in the kit's `trigger`
 * part, and `items` lays the rows out, each naming a kit item by its
 * `value`.
 *
 * Left out: the bottom sheet; submenus; the compound `menuContent`; the
 * `span` trigger; the press model where a held finger drives the highlight.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitContextMenu from "effect/ui/kit/ContextMenu";
import type * as View from "effect/ui/View";

import { HoldFittingMenu } from "./holdFittingMenu.ts";
import {
  type ElementOf,
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import {
  type DropdownMenuOption,
  menuRows,
  type MenuSize,
} from "./menuRows.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

export type ContextMenuSize = MenuSize;

// Copied from Astryx 0.7.19 `ContextMenu/ContextMenu.tsx`: `trigger` is the
// area, `menu` the surface, `popover` its layer's width.
const styles = stylex.create({
  trigger: {
    position: "relative",
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
  },
  menu: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    maxHeight: stylex.firstThatWorks(
      `min(300px, ${layerViewportInset.maxBlockSize})`,
      `min(300px, ${layerViewportInset.maxBlockSizeFallback})`,
    ),
    overflowY: "auto",
    overscrollBehavior: "contain",
    "--_dropdown-menu-radius": radiusVars["--radius-container"],
    "--_dropdown-menu-radius-top-left": "initial",
    "--_dropdown-menu-radius-top-right": "initial",
    "--_dropdown-menu-radius-bottom-right": "initial",
    "--_dropdown-menu-radius-bottom-left": "initial",
    "--_dropdown-menu-radius-start-start": "initial",
    "--_dropdown-menu-radius-start-end": "initial",
    "--_dropdown-menu-radius-end-start": "initial",
    "--_dropdown-menu-radius-end-end": "initial",
    "--_dropdown-menu-padding": spacingVars["--spacing-1"],
    padding: spacingVars["--spacing-1"],
    borderRadius: "var(--_dropdown-menu-radius)",
    backgroundColor: colorVars["--color-background-popover"],
    boxShadow: shadowVars["--shadow-low"],
    opacity: 1,
    transitionProperty: "opacity",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    userSelect: "none",
    WebkitTouchCallout: "none",
    outline: "none",
  },
  popover: {
    minWidth: "160px",
  },
  popoverCustomWidth: (width: string) => ({
    minWidth: width,
  }),
  menuMaxHeight: (maxHeight: string) => ({
    maxHeight: `min(${maxHeight}, ${layerViewportInset.maxBlockSize})`,
  }),
  wrapperContents: {
    display: "contents",
  },
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

/** The props that draw the menu, with Astryx's names and values. */
export interface ContextMenuLookProps<M> {
  /** The area a right click or a long press opens the menu over. */
  readonly children: View.Input<M>;
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: readonly DropdownMenuOption<M>[] | undefined;
  /** The menu's least width, `160px` by default. Numbers are pixels. */
  readonly menuWidth?: number | string | undefined;
  /**
   * The menu's greatest height in pixels, in place of 300px, for a menu that
   * should fit its rows. The viewport still bounds it. Astryx has it on
   * `DropdownMenu` alone; a context menu can hold the same rows.
   */
  readonly menuMaxHeight?: number | undefined;
  /** The rows' padding, `md` by default. */
  readonly size?: ContextMenuSize | undefined;
  /** The menu's accessible name, `Context menu` by default. */
  readonly label?: string | undefined;
  /** StyleX styles for the area. */
  readonly triggerXstyle?: stylex.StyleXStyles | undefined;
  /** The caller's `h.div` for the area, to set its attributes and handlers. */
  readonly element?: ElementOf<M, "div"> | undefined;
}

/** The kit `ContextMenu`'s `key`, `props` and `onEmit`. */
export type ContextMenuProps<M> = ContextMenuLookProps<M> &
  Pick<
    View.Child.Options<
      KitContextMenu.ContextMenuProps,
      KitContextMenu.ContextMenuEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

export const ContextMenuOmittedProps = {
  menuContent: {
    rule: "out-of-scope",
    reason: "The compound rows; `items` lays out the data rows.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  triggerAs: {
    rule: "out-of-scope",
    reason: "The `span` area inside prose, which no caller draws.",
  },
} satisfies OmittedProps;

const cssSize = (value: number | string) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * The kit's `ContextMenu` with Astryx's look: the area, then the menu at
 * the pointer, both in a `display: contents` wrapper.
 */
export const ContextMenu = <M>(h: Html.H<M>, props: ContextMenuProps<M>) =>
  KitContextMenu.ContextMenu(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (menu) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        menu
          .trigger(
            withStyleX(props.element ?? elementOf(h, "div"), [
              styles.trigger,
              props.triggerXstyle,
            ]),
          )
          .children(props.children),
        menu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              positionerStyles.base,
              props.menuWidth === undefined
                ? styles.popover
                : styles.popoverCustomWidth(cssSize(props.menuWidth)),
              layerAnimations.below,
            ]),
          )
          .children(
            menu
              .popup(
                withStyleX(
                  withThemeProps(elementOf(h, "div"), "context-menu", {}),
                  [
                    styles.menu,
                    props.menuMaxHeight !== undefined &&
                      styles.menuMaxHeight(cssSize(props.menuMaxHeight)),
                    surfaceEdgeStyles.edgeKeepingFocus,
                  ],
                ),
              )
              .attr("aria-label", props.label ?? "Context menu")
              .onMount(HoldFittingMenu())
              .children(
                menuRows(
                  h,
                  menu,
                  props.props.items,
                  props.items,
                  props.size ?? "md",
                ),
              ),
          ),
      ),
  });
