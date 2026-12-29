// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DropdownMenu`: the kit's `Menu` with the look of Astryx 0.7.35
 * `DropdownMenu/DropdownMenu.tsx` and `Popover/usePopover.tsx`. The rows are
 * `menuRows.ts`'s, shared with `ContextMenu`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Menu` documents it, and so are
 * `key`, `props` and `onEmit`. `button` draws the built-in `Button` trigger,
 * or `renderTrigger` one of the caller's own, and `items` lays the rows out,
 * each naming a kit item by its `value`; a `submenu` row opens a menu of its
 * own beside it.
 *
 * Left out: the bottom sheet; the press model where a held finger drives the
 * highlight.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitMenu from "effect/ui/kit/Menu";
import type * as View from "effect/ui/View";

import { Button, type ButtonLookProps } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  cssSize,
  type ElementOf,
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import {
  hasMenuPanel,
  menuPanel,
  menuPanelProps,
  type MenuPanelProps,
} from "./menuPanel.ts";
import {
  type DropdownMenuOption,
  menuPanelRows,
  type MenuSize,
} from "./menuRows.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import { scopeOf } from "./scope.ts";

export type {
  DropdownMenuCheckboxItemData,
  DropdownMenuContentData,
  DropdownMenuDividerData,
  DropdownMenuGroupData,
  DropdownMenuItemData,
  DropdownMenuOption,
  DropdownMenuRadioGroupData,
  DropdownMenuSubMenuData,
} from "./menuRows.ts";
export type { MenuFilterField } from "./menuPanel.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import type { TooltipTrigger } from "./Tooltip.ts";

const MENU_MAX_BLOCK_SIZE = `min(300px, ${layerViewportInset.maxBlockSize})`;
const MENU_MAX_BLOCK_SIZE_FALLBACK = `min(300px, ${layerViewportInset.maxBlockSizeFallback})`;

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`: `dropdown` is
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
  // Not Astryx's: a `Menubar` that moves to its next menu shows it at once.
  popoverInMenubar: {
    animationIterationCount: {
      default: 1,
      ':is([data-instant="group"] > *)': 0,
    },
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

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitMenu.Menu>[1]["view"]>
>[0];

/** What `renderTrigger` gets: the kit's `trigger` part, and whether the menu is open. */
export interface DropdownMenuTriggerParts {
  readonly trigger: KitParts["trigger"];
  readonly open: boolean;
}

/** The built-in trigger: a `Button`'s look, and the kit's part on it. */
export type DropdownMenuButton<M> = Omit<ButtonLookProps<M>, "isLoading"> & {
  /** The caller's `h.button`, to set its attributes. */
  readonly element?: ElementOf<M, "button"> | undefined;
  /** The `trigger` part of a `Tooltip` around the menu. */
  readonly tooltip?: TooltipTrigger | undefined;
};

/** The props that draw the menu, with Astryx's names. */
export interface DropdownMenuLookProps<M, R = never> extends MenuPanelProps<
  M,
  R
> {
  /** The built-in trigger; a `Button` labelled "Menu" when left out. */
  readonly button?: DropdownMenuButton<M> | undefined;
  /**
   * Ends the built-in trigger with a chevron, unless it is icon-only or has
   * an `endContent`; true by default.
   */
  readonly hasChevron?: boolean | undefined;
  /**
   * Draws the control the menu hangs off, with the kit's `trigger` part.
   * Draw it here, not inside a child component such as `Tooltip`: the kit
   * finds the trigger when the menu opens, and a child's patch lands too
   * late, so the menu opens at the page's corner. Put a `Tooltip` around
   * the `DropdownMenu` instead. It takes the place of `button`.
   */
  readonly renderTrigger?:
    | ((menu: DropdownMenuTriggerParts) => View.Input<M, R>)
    | undefined;
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: readonly DropdownMenuOption<M>[] | undefined;
  /** The menu's least width; the trigger's when left out. Numbers are pixels. */
  readonly menuWidth?: number | string | undefined;
  /**
   * The menu's greatest height in pixels, in place of 300px, for a menu that
   * should fit its rows. The viewport still bounds it.
   */
  readonly menuMaxHeight?: number | undefined;
  /** The caller's `h.div` for the menu, to set its attributes. */
  readonly element?: ElementOf<M, "div"> | undefined;
}

/** The kit `Menu`'s `key`, `props` and `onEmit`. */
export type DropdownMenuProps<M, R = never> = DropdownMenuLookProps<M, R> &
  Pick<
    View.Child.Options<KitMenu.MenuProps, KitMenu.MenuEvents, M>,
    "key" | "props" | "onEmit"
  >;

export const DropdownMenuOmittedProps = {
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  isMenuOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  onClick: {
    rule: "kit-owns-it",
    reason: "The kit's trigger handles the press; the caller has `Picked`.",
  },
  children: {
    rule: "kit-owns-it",
    reason: "`items` lays out the rows, since the kit takes them as data.",
  },
} satisfies OmittedProps;

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`: the built-in
// trigger's fill while its menu is open.
export const menuTriggerStyles = stylex.create({
  open: {
    backgroundImage: `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`,
  },
});

const builtInTrigger = <M>(
  h: Html.H<M>,
  props: Pick<DropdownMenuLookProps<M>, "button" | "hasChevron">,
  { trigger, open }: DropdownMenuTriggerParts,
) => {
  const { element, endContent, xstyle, ...button } = props.button ?? {
    label: "Menu",
  };
  return Button(h, {
    ...button,
    endContent:
      endContent ??
      (props.hasChevron !== false && button.isIconOnly !== true
        ? Icon(h, { icon: "chevronDown", size: "sm", color: "inherit" })
        : undefined),
    xstyle: [open && menuTriggerStyles.open, xstyle],
    element: trigger({ element: element ?? elementOf(h, "button") }),
  });
};

/**
 * The kit's `Menu` with Astryx's look: the trigger, then the menu on
 * the popover's surface, both in a `display: contents` wrapper, so the
 * trigger lays out as the wrapper's parent's child.
 */
export const DropdownMenu = <M, R = never>(
  h: Html.H<M>,
  props: DropdownMenuProps<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  dropdownMenuOfSize(
    h,
    props,
    props.renderTrigger === undefined ? (props.button?.size ?? "md") : "md",
  );

/**
 * `DropdownMenu` with its rows at `size`, for a port whose menu takes a size,
 * such as `BreadcrumbItem`'s `menuSize` or a `Menubar`.
 */
export const dropdownMenuOfSize = <M, R = never>(
  h: Html.H<M>,
  props: DropdownMenuProps<M, R>,
  size: MenuSize,
): View.Child<M, Types.NoInfer<R>> =>
  KitMenu.Menu(h, {
    key: props.key,
    props: {
      align: "start",
      // Astryx's `offset`, `--spacing-1`.
      sideOffset: 4,
      ...menuPanelProps(props.props, props),
      collisionPadding: layerGutter(scopeOf(h), props.props.collisionPadding),
    },
    onEmit: props.onEmit,
    view: (menu) => {
      const maxHeight =
        props.menuMaxHeight !== undefined &&
        styles.menuMaxHeight(cssSize(props.menuMaxHeight));
      const surface = withStyleX(
        withThemeProps(elementOf(h, "div"), "popover", {}),
        [
          surfaceEdgeStyles.edgeWithFocusRing,
          popoverStyles.contentWrapper,
          popoverStyles.surface,
          POPOVER_ENTRANCE[menu.side],
          styles.popoverInMenubar,
          props.menuWidth === undefined
            ? styles.popoverMatchTrigger
            : styles.popoverCustomWidth(cssSize(props.menuWidth)),
        ],
      );
      const element = withThemeProps(
        props.element ?? elementOf(h, "div"),
        "dropdown-menu",
        { presentation: "popover" },
      );
      const listXstyle = [styles.dropdown, maxHeight];
      const { rows, pinned } = menuPanelRows(
        h,
        menu,
        menuPanelProps(props.props, props),
        props,
        size,
      );
      return withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        props.renderTrigger === undefined
          ? builtInTrigger(h, props, menu)
          : props.renderTrigger({ trigger: menu.trigger, open: menu.open }),
        menu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              popoverPositionerStyles.base,
            ]),
          )
          .children(
            surface.children(
              hasMenuPanel(props)
                ? menuPanel(h, menu, props, {
                    list: element,
                    listXstyle,
                    maxHeight,
                    rows,
                    pinned,
                  })
                : menu.popup(withStyleX(element, listXstyle)).children(rows),
            ),
          ),
      );
    },
  });
