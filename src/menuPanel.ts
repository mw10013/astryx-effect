// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a `DropdownMenu` and a submenu draw around their scrolling rows: the
 * `header` and `footer` of Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx` and
 * `DropdownMenu/DropdownMenuSubMenu.tsx`, a filter field, and rows that stay
 * in place.
 *
 * Astryx puts any control in `header` and `footer`, which makes its popover a
 * dialog. Here the menu stays a menu, with only rows in its `role="menu"`: the
 * field is the kit's `input` part, and a footer's action is one of the kit's
 * items. The kit's `popup` is that menu, or with a field the box around it and
 * its `list`.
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

/** The field above the rows, whose text is the kit's `props.query`. */
export interface MenuFilterField {
  /** The field's accessible name, which is not drawn. */
  readonly label: string;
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
   * A field that filters the rows. Pass `query` in `props`, and store what
   * `RequestedQuery` asks for; `filter: null` leaves the matching to the app.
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

const hasFooterItems = <M, R>({ footerItems }: MenuPanelProps<M, R>) =>
  footerItems !== undefined && footerItems.length > 0;

export const hasMenuPanel = <M, R>(props: MenuPanelProps<M, R>) =>
  isRenderable(props.header) ||
  isRenderable(props.footer) ||
  props.filterField !== undefined ||
  hasFooterItems(props);

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`: `panel` is its
// `regionsFrame` and `list` its `menuInFrame`.
const styles = stylex.create({
  panel: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    maxHeight: stylex.firstThatWorks(
      `min(300px, ${layerViewportInset.maxBlockSize})`,
      `min(300px, ${layerViewportInset.maxBlockSizeFallback})`,
    ),
    outline: "none",
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
    minBlockSize: 0,
  },
  region: {
    flexShrink: 0,
    padding: spacingVars["--spacing-1"],
  },
  // Not Astryx's: the list of a menu with footer items, whose rows scroll in
  // `scroller`.
  splitList: {
    gap: 0,
    padding: 0,
    overflow: "hidden",
  },
  scroller: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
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
    flexShrink: 0,
    gap: spacingVars["--spacing-0-5"],
    padding: spacingVars["--spacing-1"],
  },
  // Not Astryx's, whose menu has no text for no rows: a group title's text.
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

const region = <M, R>(h: Html.H<M>, content: View.Input<M, R>) =>
  isRenderable(content)
    ? withStyleX(elementOf(h, "div"), styles.region)
        // A press on the content leaves focus in the menu.
        .on("mousedown", () => undefined, { preventDefault: "always" })
        .children(content)
    : null;

const filterBox = <M>(h: Html.H<M>, menu: KitParts, field: MenuFilterField) => {
  const clear = menu.clear(elementOf(h, "button"));
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "text-input", { size: "md" }),
    [wrapperStyles.base, wrapperStyles.textField, inputRowSizeStyles.md],
  ).children(
    withStyleX(menu.input(h.input), textInputStyles.input)
      .attr("aria-label", field.label)
      .attr("placeholder", field.placeholder)
      .attr("enterkeyhint", "search"),
    clear !== undefined && clearButton(h, `Clear ${field.label}`, clear),
  );
};

/**
 * The header, the field, the menu of `rows` and `pinned` rows, and the footer.
 * `list` is the caller's element, in the look its menu has alone.
 */
export const menuPanel = <M, R>(
  h: Html.H<M>,
  menu: KitParts,
  props: MenuPanelProps<M, R>,
  parts: {
    readonly list: ElementOf<M, "div">;
    readonly listXstyle: stylex.StyleXStyles;
    readonly maxHeight?: stylex.StyleXStyles | undefined;
    readonly rows: View.Input<M>;
    readonly pinned: View.Input<M>;
  },
) => {
  const isSplit = hasFooterItems(props);
  const hasField = props.filterField !== undefined;
  const panel = elementOf<M, "div">(h, "div");
  return withStyleX(hasField ? menu.popup(panel) : panel, [
    styles.panel,
    parts.maxHeight,
  ]).children(
    region(h, props.header),
    props.filterField !== undefined &&
      withStyleX(elementOf(h, "div"), styles.region).children(
        filterBox(h, menu, props.filterField),
      ),
    props.filterField !== undefined &&
      menu
        .empty(withStyleX(elementOf(h, "div"), styles.empty))
        ?.children(props.filterField.emptyText ?? "No results found"),
    withStyleX((hasField ? menu.list : menu.popup)(parts.list), [
      parts.listXstyle,
      styles.list,
      isSplit && styles.splitList,
    ]).children(
      isSplit
        ? [
            withStyleX(elementOf(h, "div"), styles.scroller).children(
              parts.rows,
            ),
            withStyleX(elementOf(h, "div"), styles.pinned).children(
              parts.pinned,
            ),
          ]
        : parts.rows,
    ),
    region(h, props.footer),
  );
};
