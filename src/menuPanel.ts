// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a `DropdownMenu` and a submenu draw around their rows, from Astryx
 * 0.7.35 `DropdownMenu/DropdownMenu.tsx` and
 * `DropdownMenu/DropdownMenuSubMenu.tsx`.
 *
 * Astryx takes any control in `header` and `footer`, and its popover is then a
 * dialog. Here it stays a menu: they take no focus, and `filterField` and
 * `footerItems` are kit parts.
 */

import {
  colorVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as KitMenu from "effect/ui/kit/Menu";
import type * as View from "effect/ui/View";

import { clearButton } from "./clearButton.ts";
import { wrapperStyles } from "./fieldParts.ts";
import {
  type ElementOf,
  elementOf,
  isRenderable,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import type { DropdownMenuOption } from "./menuRows.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";

/** The field above the rows. */
export interface MenuFilterField {
  /** The field's accessible name, which is not drawn. */
  readonly label: string;
  /** The field's text, which the app stores: the kit's `props.query`. */
  readonly query: string;
  readonly placeholder?: string | undefined;
  /** Drawn while no row matches; "No results found" by default. */
  readonly emptyText?: string | undefined;
}

export interface MenuPanelProps<M, R = never> {
  /**
   * Content above the rows that takes no focus, such as a title. For a filter
   * use `filterField`; for other controls beside a list, use `Popover` or
   * `ComplexSelector`.
   */
  readonly header?: View.Input<M, R> | undefined;
  /**
   * A field that filters the rows. Store what `RequestedQuery` asks for;
   * `filter: null` in `props` leaves the matching to the app.
   */
  readonly filterField?: MenuFilterField | undefined;
  /**
   * Rows kept in place below the scrolling ones, such as "Create folder". Each
   * is a kit item, listed last in `props.items`, and the filter hides it too.
   */
  readonly footerItems?: readonly DropdownMenuOption<M>[] | undefined;
  /** Content below the rows that takes no focus, such as a count or a hint. */
  readonly footer?: View.Input<M, R> | undefined;
}

/** The kit `Menu`'s `props` for a menu with this panel. */
export const menuPanelProps = <
  P extends { readonly query?: string | undefined },
>(
  props: P,
  { filterField }: Pick<MenuPanelProps<never>, "filterField">,
): P =>
  filterField === undefined ? props : { ...props, query: filterField.query };

const hasFooterItems = <M, R>({ footerItems }: MenuPanelProps<M, R>) =>
  footerItems !== undefined && footerItems.length > 0;

export const hasMenuPanel = <M, R>(props: MenuPanelProps<M, R>) =>
  isRenderable(props.header) ||
  isRenderable(props.footer) ||
  props.filterField !== undefined ||
  hasFooterItems(props);

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`.
const styles = stylex.create({
  regionsFrame: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    maxHeight: stylex.firstThatWorks(
      `min(300px, ${layerViewportInset.maxBlockSize})`,
      `min(300px, ${layerViewportInset.maxBlockSizeFallback})`,
    ),
    outline: "none",
  },
  menuInFrame: {
    flexGrow: 1,
    flexShrink: 1,
    minBlockSize: 0,
  },
  region: {
    flexShrink: 0,
    padding: spacingVars["--spacing-1"],
  },
});

const ownStyles = stylex.create({
  splitList: {
    gap: 0,
    padding: 0,
    overflow: "hidden",
  },
  scroller: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    // Gives way to the pinned rows until nothing of it is left.
    flexShrink: 1_000_000,
    minBlockSize: 0,
    gap: spacingVars["--spacing-0-5"],
    padding: spacingVars["--spacing-1"],
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
  },
  pinned: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 1,
    minBlockSize: 0,
    gap: spacingVars["--spacing-0-5"],
    padding: spacingVars["--spacing-1"],
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
  },
  empty: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
});

type KitParts = Pick<
  Parameters<NonNullable<Parameters<typeof KitMenu.Menu>[1]["view"]>>[0],
  "popup" | "list" | "input" | "clear" | "empty"
>;

/** A press on `element` leaves focus in the menu or its field. */
export const keepsMenuFocus = <M>(element: ElementOf<M, "div">) =>
  element.on("mousedown", () => undefined, { preventDefault: "always" });

const focusKeepingRegion = <M, R>(
  h: Html.H<M>,
  key: string,
  content: View.Input<M, R>,
) =>
  isRenderable(content)
    ? keepsMenuFocus(withStyleX(elementOf(h, "div"), styles.region))
        .key(key)
        .children(content)
    : null;

const filterBox = <M>(
  h: Html.H<M>,
  menu: KitParts,
  field: MenuFilterField,
  input: Html.H<M>["input"],
) => {
  const clear = menu.clear(elementOf(h, "button"));
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "text-input", { size: "md" }),
    [wrapperStyles.base, wrapperStyles.textField, inputRowSizeStyles.md],
  ).children(
    withStyleX(input, textInputStyles.input)
      .attr("aria-label", field.label)
      .attr("placeholder", field.placeholder)
      .attr("enterkeyhint", "search"),
    clear !== undefined && clearButton(h, `Clear ${field.label}`, clear),
  );
};

/**
 * Draws the header, the filter field, the rows and the footer.
 */
export const menuPanel = <M, R>(
  h: Html.H<M>,
  menu: KitParts,
  props: MenuPanelProps<M, R>,
  parts: {
    readonly list: ElementOf<M, "div">;
    readonly listXstyle: stylex.StyleXStyles;
    readonly maxHeight?: stylex.StyleXStyles | undefined;
    readonly filter?: Html.H<M>["input"] | undefined;
    readonly rows: View.Input<M>;
    readonly pinned: View.Input<M>;
  },
) => {
  const isSplit = hasFooterItems(props);
  const hasField = parts.filter !== undefined;
  const panel = elementOf<M, "div">(h, "div");
  return withStyleX(hasField ? menu.popup(panel) : panel, [
    styles.regionsFrame,
    parts.maxHeight,
  ]).children(
    focusKeepingRegion(h, "header", props.header),
    props.filterField !== undefined &&
      parts.filter !== undefined &&
      withStyleX(elementOf(h, "div"), styles.region)
        .key("filter")
        .children(filterBox(h, menu, props.filterField, parts.filter)),
    props.filterField !== undefined &&
      menu
        .empty(withStyleX(elementOf(h, "div"), ownStyles.empty))
        ?.key("empty")
        .children(props.filterField.emptyText ?? "No results found"),
    withStyleX((hasField ? menu.list : menu.popup)(parts.list), [
      parts.listXstyle,
      styles.menuInFrame,
      isSplit && ownStyles.splitList,
    ])
      .key("list")
      .children(
        isSplit
          ? [
              withStyleX(elementOf(h, "div"), ownStyles.scroller).children(
                parts.rows,
              ),
              withStyleX(elementOf(h, "div"), ownStyles.pinned).children(
                parts.pinned,
              ),
            ]
          : parts.rows,
      ),
    focusKeepingRegion(h, "footer", props.footer),
  );
};
