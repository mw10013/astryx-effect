// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DropdownMenu`, its look ported from Astryx 0.7.19
 * `DropdownMenu/DropdownMenu.tsx` and `Popover/usePopover.tsx`, and drawn on
 * the kit's `Menu`. The rows are `menuRows.ts`'s, shared with `ContextMenu`.
 *
 * The behavior props, `key`, `props` and `onEmit`, are the kit's, as
 * `effect/ui/kit/Menu` documents them: the caller owns `open`, the kit's
 * `items` are the rows' labels, disabled and checked states, and the kit
 * owns the keyboard, the typeahead, the pointer and the placement. The look
 * props keep Astryx's names. `renderTrigger` draws the control the menu hangs
 * off with the kit's `trigger` part; Astryx's `items` lays the rows out, each
 * naming a kit item by its `value`.
 *
 * Left out: the built-in `button` trigger and its chevron; the bottom sheet;
 * the header and footer regions; submenus; the press model where a held
 * finger drives the highlight.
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
import * as KitMenu from "effect/ui/kit/Menu";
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

export type {
  DropdownMenuDividerData,
  DropdownMenuItemData,
  DropdownMenuOption,
  DropdownMenuRadioGroupData,
} from "./menuRows.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

const MENU_MAX_BLOCK_SIZE = `min(300px, ${layerViewportInset.maxBlockSize})`;
const MENU_MAX_BLOCK_SIZE_FALLBACK = `min(300px, ${layerViewportInset.maxBlockSizeFallback})`;

// Copied from Astryx 0.7.19 `DropdownMenu/DropdownMenu.tsx`: `dropdown` is
// the menu, `popoverMatchTrigger` its layer's width.
const styles = stylex.create({
  dropdown: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    outline: "none",
    WebkitTouchCallout: "none",
    userSelect: "none",
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxHeight: stylex.firstThatWorks(
      MENU_MAX_BLOCK_SIZE,
      MENU_MAX_BLOCK_SIZE_FALLBACK,
    ),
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
    opacity: 1,
    transitionProperty: "opacity",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
  },
  popoverMatchTrigger: {
    minWidth: stylex.firstThatWorks(
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSize})`,
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSizeFallback})`,
    ),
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

// Copied from Astryx 0.7.19 `Popover/usePopover.tsx`: the popover's surface.
const surfaceStyles = stylex.create({
  surface: {
    position: "relative",
    backgroundColor: colorVars["--color-background-popover"],
    color: colorVars["--color-text-primary"],
    "--_popover-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_popover-radius)",
    boxShadow: shadowVars["--shadow-low"],
  },
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Astryx's offset, `--spacing-1`, is padding on the side
// facing the trigger, so the pointer can cross it to the menu.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
  top: { paddingBlockEnd: spacingVars["--spacing-1"] },
  bottom: { paddingBlockStart: spacingVars["--spacing-1"] },
  left: { paddingInlineEnd: spacingVars["--spacing-1"] },
  right: { paddingInlineStart: spacingVars["--spacing-1"] },
  "inline-start": { paddingInlineEnd: spacingVars["--spacing-1"] },
  "inline-end": { paddingInlineStart: spacingVars["--spacing-1"] },
});

const ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const;

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitMenu.Menu>[1]["view"]>
>[0];

/** What `renderTrigger` gets: the kit's `trigger` part, and whether the menu is open. */
export interface DropdownMenuTriggerParts {
  readonly trigger: KitParts["trigger"];
  readonly open: boolean;
}

/** The props that draw the menu, with Astryx's names. */
export interface DropdownMenuLookProps<M> {
  /**
   * Draws the control the menu hangs off, with the kit's `trigger` part.
   * Draw it here, not inside a child component such as `Tooltip`: the kit
   * finds the trigger when the menu opens, and a child's patch lands too
   * late, so the menu opens at the page's corner. Put a `Tooltip` around
   * the `DropdownMenu` instead.
   */
  readonly renderTrigger: (menu: DropdownMenuTriggerParts) => View.Input<M>;
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: readonly DropdownMenuOption<M>[] | undefined;
  /** The menu's least width; the trigger's when left out. Numbers are pixels. */
  readonly menuWidth?: number | string | undefined;
  /**
   * The menu's greatest height in pixels, in place of 300px, for a menu that
   * should fit its rows. The viewport still bounds it.
   */
  readonly menuMaxHeight?: number | undefined;
  /** The caller's `h.div` for the menu, to set its attributes, such as `aria-label`. */
  readonly element?: ElementOf<M, "div"> | undefined;
}

/** The kit `Menu`'s `key`, `props` and `onEmit`. */
export type DropdownMenuProps<M> = DropdownMenuLookProps<M> &
  Pick<
    View.Child.Options<KitMenu.MenuProps, KitMenu.MenuEvents, M>,
    "key" | "props" | "onEmit"
  >;

export const DropdownMenuOmittedProps = {
  button: {
    rule: "out-of-scope",
    reason:
      "The built-in `Button` trigger; every menu in the app hangs off its own control through `renderTrigger`.",
  },
  hasChevron: {
    rule: "out-of-scope",
    reason: "The chevron on the built-in `button` trigger.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  isMenuOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  header: {
    rule: "out-of-scope",
    reason: "Content above the rows, which no menu in the app draws.",
  },
  footer: {
    rule: "out-of-scope",
    reason: "Content below the rows, which no menu in the app draws.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  onClick: {
    rule: "kit-owns-it",
    reason: "The kit's trigger handles the press; the caller has `Picked`.",
  },
  children: {
    rule: "out-of-scope",
    reason: "The compound rows; `items` lays out the data rows.",
  },
} satisfies OmittedProps;

const cssSize = (value: number | string) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * The kit's `Menu` with Astryx's look: the caller's trigger, then the menu
 * on the popover's surface, both in a `display: contents` wrapper, so the
 * trigger lays out as the wrapper's parent's child.
 */
export const DropdownMenu = <M>(h: Html.H<M>, props: DropdownMenuProps<M>) =>
  dropdownMenuOfSize(h, props, "md");

/**
 * `DropdownMenu` with its rows at `size`, for a port whose menu takes a size,
 * such as `BreadcrumbItem`'s `menuSize`.
 */
export const dropdownMenuOfSize = <M>(
  h: Html.H<M>,
  props: DropdownMenuProps<M>,
  size: MenuSize,
) =>
  KitMenu.Menu(h, {
    key: props.key,
    props: { align: "start", ...props.props },
    onEmit: props.onEmit,
    view: (menu) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        props.renderTrigger({ trigger: menu.trigger, open: menu.open }),
        menu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              positionerStyles.base,
              positionerStyles[menu.side],
              props.menuWidth === undefined
                ? styles.popoverMatchTrigger
                : styles.popoverCustomWidth(cssSize(props.menuWidth)),
            ]),
          )
          .children(
            withStyleX(withThemeProps(elementOf(h, "div"), "popover", {}), [
              surfaceEdgeStyles.edgeWithFocusRing,
              surfaceStyles.surface,
              ENTRANCE[menu.side],
            ]).children(
              menu
                .popup(
                  withStyleX(
                    withThemeProps(
                      props.element ?? elementOf(h, "div"),
                      "dropdown-menu",
                      {
                        presentation: "popover",
                      },
                    ),
                    [
                      styles.dropdown,
                      props.menuMaxHeight !== undefined &&
                        styles.menuMaxHeight(cssSize(props.menuMaxHeight)),
                    ],
                  ),
                )
                .onMount(HoldFittingMenu())
                .children(
                  menuRows(h, menu, props.props.items, props.items, size),
                ),
            ),
          ),
      ),
  });
