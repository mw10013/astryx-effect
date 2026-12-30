// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ContextMenu`: the kit's `ContextMenu` with the look of Astryx
 * 0.7.35 `ContextMenu/ContextMenu.tsx`. The rows are `menuRows.ts`'s, shared
 * with `DropdownMenu`.
 *
 * The behavior is the kit's, as `effect/ui/kit/ContextMenu` documents it, and
 * so are `key`, `props` and `onEmit`. `children` is the area that opens the
 * menu, and `items` lays the rows out, each naming a kit item by its `value`.
 *
 * The kit's `trigger` part takes only a `<div>`, so `triggerAs: "span"` is an
 * inline `<div>`.
 *
 * Left out: the press model where a held finger drives the
 * highlight.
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
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitContextMenu from "effect/ui/kit/ContextMenu";
import type * as View from "effect/ui/View";

import { drawerDropdown } from "./DropdownMenu.ts";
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
  type DropdownMenuOption,
  type MenuRowParts,
  menuRows,
  type MenuSize,
} from "./menuRows.ts";
import { popoverPositionerStyles } from "./Popover.ts";
import { popupPresentation, type Presentation } from "./popupPresentation.ts";
import { scopeOf } from "./scope.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

export type ContextMenuSize = MenuSize;

// Copied from Astryx 0.7.35 `ContextMenu/ContextMenu.tsx` and
// `ContextMenu/ContextMenuSurface.tsx`: `trigger` is the area, `menu` the
// surface, `popover` its layer's width.
const styles = stylex.create({
  trigger: {
    position: "relative",
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
  },
  triggerInline: {
    display: "inline",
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

/** The props that draw the menu, with Astryx's names and values. */
export interface ContextMenuLookProps<M, R = never> {
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  /** The area a right click or a long press opens the menu over. */
  readonly children: View.Input<M, R>;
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
  /**
   * `span` lays the area out inline, for a reference inside prose. It is still
   * a `<div>`, so put it in a `<div>`, not a `<p>`, which the HTML parser ends
   * at a `<div>`.
   */
  readonly triggerAs?: "div" | "span" | undefined;
  /** StyleX styles for the area. */
  readonly triggerXstyle?: stylex.StyleXStyles | undefined;
  /** The caller's `h.div` for the area, to set its attributes and handlers. */
  readonly element?: ElementOf<M, "div"> | undefined;
}

/** The kit `ContextMenu`'s `key`, `props` and `onEmit`. */
export type ContextMenuProps<M, R = never> = ContextMenuLookProps<M, R> &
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
    rule: "kit-owns-it",
    reason: "`items` lays out the rows, since the kit takes them as data.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
} satisfies OmittedProps;

const contextMenu = <M, R>(
  h: Html.H<M>,
  props: ContextMenuProps<M, R>,
  presentation: "popover" | "sheet",
): View.Child<M, Types.NoInfer<R>> => {
  const label = props.label ?? "Context menu";
  const id = props.props.id ?? h.id("context-menu", props.key ?? label);
  const onEmit = props.onEmit;
  return KitContextMenu.ContextMenu<M, R>(h, {
    key: props.key,
    props: {
      ...props.props,
      ...(presentation === "sheet" && { id }),
      collisionPadding: layerGutter(scopeOf(h), props.props.collisionPadding),
    },
    onEmit:
      presentation === "popover"
        ? props.onEmit
        : (event) => {
            if (event._tag === "Highlighted" || event._tag === "Settled")
              return;
            if (typeof onEmit === "function") return onEmit(event);
            switch (event._tag) {
              case "RequestedOpen": {
                return onEmit?.RequestedOpen(event);
              }
              case "RequestedClose": {
                return onEmit?.RequestedClose(event);
              }
              case "Picked": {
                return onEmit?.Picked(event);
              }
            }
          },
    view: (menu) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        menu
          .trigger(
            withStyleX(props.element ?? elementOf(h, "div"), [
              styles.trigger,
              props.triggerAs === "span" && styles.triggerInline,
              props.triggerXstyle,
            ]),
          )
          .children(props.children),
        presentation === "popover"
          ? contextMenuLayer(h, menu, {
              ...props,
              rows: props.items,
              items: props.props.items,
            })
          : drawerDropdown<M, R>(
              h,
              {
                button: { label },
                props: { ...props.props, id },
                items: props.items,
                element: withThemeProps(
                  elementOf(h, "div"),
                  "context-menu",
                  {},
                ),
                renderTrigger: () => null,
                onEmit: (event) => {
                  if (event._tag === "RequestedQuery") return;
                  if (typeof onEmit === "function") return onEmit(event);
                  switch (event._tag) {
                    case "RequestedOpen": {
                      return onEmit?.RequestedOpen(event);
                    }
                    case "RequestedClose": {
                      return onEmit?.RequestedClose(event);
                    }
                    case "Highlighted": {
                      return onEmit?.Highlighted(event);
                    }
                    case "Picked": {
                      return onEmit?.Picked(event);
                    }
                    case "Settled": {
                      return onEmit?.Settled(event);
                    }
                  }
                },
              },
              props.size ?? "md",
              true,
            ),
      ),
  });
};

export const ContextMenu = <M, R = never>(
  h: Html.H<M>,
  props: ContextMenuProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const presentation = props.presentation ?? "popover";
  return presentation === "popover"
    ? contextMenu(h, props, "popover")
    : popupPresentation(
        h,
        props.key,
        { presentation, open: props.props.open, waitForSheet: true },
        (surface) =>
          contextMenu(h, props, surface === "sheet" ? "sheet" : "popover"),
      );
};

/** The menu a `ContextMenu`'s trigger opens, for a port that draws its own. */
export const contextMenuLayer = <M>(
  h: Html.H<M>,
  menu: Pick<KitContextMenu.ContextMenuParts, "positioner" | "popup"> &
    MenuRowParts,
  options: Pick<
    ContextMenuLookProps<M>,
    "menuWidth" | "menuMaxHeight" | "size" | "label"
  > & {
    readonly items: KitContextMenu.ContextMenuProps["items"];
    readonly rows?: readonly DropdownMenuOption<M>[] | undefined;
  },
) =>
  menu
    .positioner(
      withStyleX(elementOf(h, "div"), [
        layerTextReset.reset,
        popoverPositionerStyles.base,
        options.menuWidth === undefined
          ? styles.popover
          : styles.popoverCustomWidth(cssSize(options.menuWidth)),
      ]),
    )
    .children(
      menu
        .popup(
          withStyleX(withThemeProps(elementOf(h, "div"), "context-menu", {}), [
            styles.menu,
            // On the positioner, its transform would shrink the kit's
            // page-wide blocker inside it to the menu's box.
            layerAnimations.below,
            options.menuMaxHeight !== undefined &&
              styles.menuMaxHeight(cssSize(options.menuMaxHeight)),
            surfaceEdgeStyles.edgeKeepingFocus,
          ]),
        )
        .attr("aria-label", options.label ?? "Context menu")
        .children(
          menuRows(h, menu, options.items, options.rows, options.size ?? "md"),
        ),
    );
