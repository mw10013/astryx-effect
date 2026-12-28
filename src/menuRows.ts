// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The rows `DropdownMenu` and `ContextMenu` share, their look ported from
 * Astryx 0.7.35 `DropdownMenu/DropdownMenuItem.tsx`,
 * `DropdownMenu/DropdownMenuRadioItem.tsx`,
 * `DropdownMenu/DropdownMenuDivider.tsx`,
 * `DropdownMenu/menuRowCorners.stylex.ts` and
 * `Divider/Divider.tsx`, and drawn with the kit menu's `item`,
 * `radioGroup`, `radioItem` and `separator` parts. A row with an `href` is
 * the kit's `linkItem`, an anchor, so Enter follows it. A `submenu` row, its
 * look from `DropdownMenu/DropdownMenuSubMenu.tsx`, opens another kit `Menu`
 * beside it, whose `open` the caller holds as it holds the menu's own.
 *
 * Left out: a section of rows under a title; the radio's hover tint; the
 * press feedback a held finger paints; the submenu that takes its parent's
 * place on a phone, which here opens beside its row.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as KitContextMenu from "effect/ui/kit/ContextMenu";
import * as KitMenu from "effect/ui/kit/Menu";
import type * as View from "effect/ui/View";

import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import {
  elementOf,
  isRenderable,
  LAYER_GUTTER,
  type OmittedProps,
  relFor,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { densityStyles, itemStyles } from "./Item.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { popoverPositionerStyles } from "./Popover.ts";
import { RadioIndicator } from "./RadioList.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

export type MenuSize = "sm" | "md" | "lg";

/** One row: the kit item of this `value`, with Astryx's look. */
export interface DropdownMenuItemData<M = never> {
  readonly value: string;
  /** `destructive` draws the label in the error color. */
  readonly variant?: "default" | "destructive" | undefined;
  /** Content after the label, such as a shortcut, which the caller styles. */
  readonly endContent?: View.Input<M> | undefined;
  /** A glyph, or a registered name, before the label. */
  readonly icon?: Glyph | IconName | NamespacedIconName | undefined;
  /** A line below the label. */
  readonly description?: View.Input<M> | undefined;
  /** Where the row navigates; the row is then the kit's `linkItem`, an anchor. */
  readonly href?: string | undefined;
  /** The link's target; `_blank` adds `noopener noreferrer` to `rel`. */
  readonly target?: "_blank" | "_self" | undefined;
  readonly rel?: string | undefined;
  /** Whether picking the row closes the menu; `true` when left out. */
  readonly hasCloseOnSelect?: boolean | undefined;
}

export const DropdownMenuItemOmittedProps = {
  label: { rule: "kit-owns-it", reason: "The kit item's `label`." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit item's `disabled`." },
  onClick: {
    rule: "kit-owns-it",
    reason: "The menu's `Picked` event names the row by its `value`.",
  },
  xstyle: {
    rule: "out-of-scope",
    reason: "No menu in the app restyles one row.",
  },
  ref: { rule: "react-runtime", reason: "A React ref." },
} satisfies OmittedProps;

export const DropdownMenuSubMenuOmittedProps = {
  label: { rule: "kit-owns-it", reason: "The kit item's `label`." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit item's `disabled`." },
  children: {
    rule: "out-of-scope",
    reason: "The compound rows; `items` lays out the data rows.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  delay: { rule: "kit-owns-it", reason: "The kit's `props.delay`." },
  hideDelay: { rule: "kit-owns-it", reason: "The kit's `props.closeDelay`." },
  presentation: {
    rule: "out-of-scope",
    reason: "The drill-in; the kit's flyout is the one presentation.",
  },
  hasSpinner: { rule: "out-of-scope", reason: "Rows that load late." },
  menuWidth: { rule: "out-of-scope", reason: "Astryx's 160px least width." },
  header: { rule: "out-of-scope", reason: "Content above the rows." },
  footer: { rule: "out-of-scope", reason: "Content below the rows." },
  xstyle: {
    rule: "out-of-scope",
    reason: "No menu in the app restyles one row.",
  },
  menuDataTestId: { rule: "out-of-scope", reason: "A test id." },
  ref: { rule: "react-runtime", reason: "A React ref." },
} satisfies OmittedProps;

/** A rule between groups of rows. */
export interface DropdownMenuDividerData {
  readonly type: "divider";
}

/**
 * The kit radio items of these values, in the kit's `radioGroup`. Each is
 * checked when its kit item has `checked: true`.
 */
export interface DropdownMenuRadioGroupData<M = never> {
  readonly type: "radio-group";
  /** The group's accessible name. */
  readonly label: string;
  readonly items: readonly DropdownMenuItemData<M>[];
}

/**
 * Astryx's `DropdownMenuSubMenu`: the kit item of this `value`, which opens a
 * menu of its own beside it. `props` and `onEmit` are that menu's, the kit
 * `Menu`'s, and `items` lays out its rows.
 */
export interface DropdownMenuSubMenuData<M = never>
  extends
    Pick<DropdownMenuItemData<M>, "value" | "icon" | "description">,
    Pick<
      View.Child.Options<
        Omit<KitMenu.MenuProps, "parentItem">,
        KitMenu.MenuEvents,
        M
      >,
      "props" | "onEmit"
    > {
  readonly type: "submenu";
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: readonly DropdownMenuOption<M>[] | undefined;
}

export type DropdownMenuOption<M = never> =
  | DropdownMenuItemData<M>
  | DropdownMenuSubMenuData<M>
  | DropdownMenuDividerData
  | DropdownMenuRadioGroupData<M>;

/** The kit parts a menu's rows are drawn with, a `Menu`'s or a `ContextMenu`'s. */
export type MenuRowParts = Pick<
  KitContextMenu.ContextMenuParts,
  "item" | "linkItem" | "separator" | "radioGroup" | "radioItem"
>;

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuItem.tsx`; `radioRoot`
// is `DropdownMenu/DropdownMenuRadioItem.tsx`'s `root`.
const rowStyles = stylex.create({
  root: {
    boxSizing: "border-box",
    width: "100%",
    paddingInline: spacingVars["--spacing-2"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: {
      default: "transparent",
      ":focus": `var(--_menu-row-focus-paint, ${colorVars["--color-overlay-hover"]})`,
      "@media (hover: hover)": {
        default: null,
        ':active:where(:not(:disabled,[aria-disabled="true"]))': `var(--_menu-row-active-paint, ${colorVars["--color-overlay-pressed"]})`,
      },
    },
    borderWidth: 0,
    borderStyle: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
    outlineOffset: `calc(-1 * ${focusVars["--focus-outline-width"]})`,
  },
  radioRoot: {
    width: "100%",
    color: colorVars["--color-text-primary"],
    backgroundColor: {
      default: "transparent",
      ":focus": `var(--_menu-row-focus-paint, ${colorVars["--color-overlay-hover"]})`,
    },
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    outlineOffset: `calc(-1 * ${focusVars["--focus-outline-width"]})`,
  },
  disabled: {
    opacity: 0.5,
    cursor: "default",
  },
  destructive: {
    color: colorVars["--color-text-error"],
    "--_item-label-color": colorVars["--color-text-error"],
    "--_item-description-color": colorVars["--color-text-error"],
  },
  // Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuSubMenu.tsx`.
  open: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  linkRoot: {
    color: "inherit",
    textDecoration: "none",
  },
  marker: {
    pointerEvents: "none",
    order: {
      default: 0,
      "@media (pointer: coarse)": 1,
    },
    marginInlineStart: {
      default: 0,
      "@media (pointer: coarse)": "auto",
    },
  },
});

// Copied from Astryx 0.7.35 `DropdownMenu/menuRowSize.stylex.ts`.
const rowSizeStyles = stylex.create({
  sm: {
    paddingBlock: spacingVars["--spacing-1"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-1-5"],
  },
  lg: {
    paddingBlock: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.35 `DropdownMenu/menuRowSize.stylex.ts`.
const indicatorFit = stylex.create({
  sm: { marginBlock: "min(0px, calc((1lh - 20px) / 2))" },
  md: { marginBlock: "min(0px, calc((1lh - 24px) / 2))" },
});

// Copied from Astryx 0.7.35 `DropdownMenu/menuRowCorners.stylex.ts`.
const cornerStyles = stylex.create({
  root: {
    borderRadius: `max(0px, calc(var(--_dropdown-menu-radius, ${spacingVars["--spacing-2"]}) - var(--_dropdown-menu-padding, ${spacingVars["--spacing-1"]})))`,
  },
});

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuRadioGroup.tsx`.
const radioGroupStyles = stylex.create({
  group: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
});

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuSubMenu.tsx`: `menu`
// and `popover` are its flyout, `caret` the row's chevron, and `mirror`
// `DropdownMenu/menuDirectionMirror.stylex.ts`'s.
const submenuStyles = stylex.create({
  menu: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    maxHeight: stylex.firstThatWorks(
      `min(300px, ${layerViewportInset.maxBlockSize})`,
      `min(300px, ${layerViewportInset.maxBlockSizeFallback})`,
    ),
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
    outline: "none",
    WebkitTouchCallout: "none",
    userSelect: "none",
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
  },
  popover: {
    minWidth: stylex.firstThatWorks(
      `min(160px, ${layerViewportInset.maxInlineSize})`,
      `min(160px, ${layerViewportInset.maxInlineSizeFallback})`,
      "160px",
    ),
  },
  caret: {
    display: "flex",
    alignItems: "center",
  },
  mirror: {
    transform: { default: null, ":dir(rtl)": "scaleX(-1)" },
  },
  wrapperContents: {
    display: "contents",
  },
});

// Copied from Astryx 0.7.35 `Divider/Divider.tsx`, a horizontal subtle
// divider, and `DropdownMenu/DropdownMenuDivider.tsx`'s margin.
const dividerStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    marginBlock: spacingVars["--spacing-1"],
  },
  line: {
    height: borderVars["--border-width"],
    flexGrow: 1,
    flexShrink: 1,
    backgroundColor: colorVars["--color-border"],
  },
});

const isDivider = <M>(
  option: DropdownMenuOption<M>,
): option is DropdownMenuDividerData =>
  "type" in option && option.type === "divider";

const isRadioGroup = <M>(
  option: DropdownMenuOption<M>,
): option is DropdownMenuRadioGroupData<M> =>
  "type" in option && option.type === "radio-group";

const isSubmenu = <M>(
  option: DropdownMenuOption<M>,
): option is DropdownMenuSubMenuData<M> =>
  "type" in option && option.type === "submenu";

/** The row's icon, label, description and end content, in Item's cells. */
const rowContent = <M>(
  h: Html.H<M>,
  item: KitMenu.MenuItem,
  data: DropdownMenuItemData<M>,
) => [
  data.icon === undefined
    ? null
    : withStyleX(elementOf(h, "span"), itemStyles.startContent).children(
        Icon(h, {
          icon: data.icon,
          size: "sm",
          color: data.variant === "destructive" ? "error" : "secondary",
        }),
      ),
  withStyleX(elementOf(h, "span"), [
    itemStyles.content,
    item.disabled === true && itemStyles.disabledContent,
  ]).children(
    withStyleX(elementOf(h, "span"), itemStyles.label).children(item.label),
    isRenderable(data.description)
      ? withStyleX(elementOf(h, "span"), [
          itemStyles.description,
          typeof data.description === "string" && itemStyles.singleTruncate,
        ]).children(data.description)
      : null,
  ),
  data.endContent === undefined
    ? null
    : withStyleX(elementOf(h, "span"), [
        itemStyles.endContent,
        item.disabled === true && itemStyles.disabledContent,
      ])
        .attr("aria-hidden", "true")
        .children(data.endContent),
];

const ROW_BASE = [
  itemStyles.root,
  densityStyles.balanced,
  itemStyles.interactive,
  focusOutlineStyles.focusVisible,
];

const radioRow = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  item: KitMenu.MenuItem,
  data: DropdownMenuItemData<M>,
  size: MenuSize,
) => {
  const isChecked = item.checked === true;
  const isDisabled = item.disabled === true;
  const controlSize = size === "sm" ? "sm" : "md";
  const element = withStyleX(
    withThemeProps(
      withThemeProps(elementOf(h, "div"), "item", {
        density: "balanced",
        align: "center",
      }),
      "dropdown-menu-item",
      { size },
    ),
    [
      ...ROW_BASE,
      rowStyles.radioRoot,
      rowSizeStyles[size],
      cornerStyles.root,
      isDisabled && rowStyles.disabled,
    ],
  );
  return menu.radioItem({ element, value: item.value }).children(
    withStyleX(
      withThemeProps(
        RadioIndicator(h, {
          state: isChecked ? "checked" : "unchecked",
          isDisabled,
          size: controlSize,
        }),
        "dropdown-menu-radio",
        {
          size: controlSize,
          checked: isChecked ? "checked" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ),
      [rowStyles.marker, indicatorFit[controlSize]],
    ),
    ...rowContent(h, item, data),
  );
};

const actionLook = <B extends Styled<B>>(
  element: B,
  size: MenuSize,
  state: {
    readonly isDisabled: boolean;
    readonly isDestructive?: boolean;
    readonly isLink?: boolean;
    readonly isOpen?: boolean;
  },
): B =>
  withStyleX(
    withThemeProps(
      withThemeProps(element, "item", {
        density: "balanced",
        align: "center",
      }),
      "dropdown-menu-item",
      {
        size,
        variant: state.isDestructive === true ? "destructive" : undefined,
      },
    ),
    [
      ...ROW_BASE,
      state.isLink === true && rowStyles.linkRoot,
      rowStyles.root,
      cornerStyles.root,
      rowSizeStyles[size],
      state.isOpen === true && rowStyles.open,
      state.isDestructive === true && rowStyles.destructive,
      state.isDisabled && rowStyles.disabled,
    ],
  );

const actionRow = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  item: KitMenu.MenuItem,
  data: DropdownMenuItemData<M>,
  size: MenuSize,
) => {
  const isDisabled = item.disabled === true;
  const state = {
    isDisabled,
    isDestructive: data.variant === "destructive",
    isLink: data.href !== undefined,
  };
  const closeOnClick = data.hasCloseOnSelect ?? true;
  const row =
    data.href === undefined
      ? menu.item({
          element: actionLook(elementOf(h, "div"), size, state),
          value: item.value,
          closeOnClick,
        })
      : menu.linkItem({
          element: actionLook(elementOf(h, "a"), size, state)
            .attr("href", isDisabled ? undefined : data.href)
            .attr("target", isDisabled ? undefined : data.target)
            .attr("rel", isDisabled ? undefined : relFor(data.target, data.rel))
            .attr("draggable", "false"),
          value: item.value,
          closeOnClick,
        });
  return row.children(...rowContent(h, item, data));
};

const submenuRow = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  item: KitMenu.MenuItem,
  data: DropdownMenuSubMenuData<M>,
  size: MenuSize,
): View.Child<M> =>
  KitMenu.Menu(h, {
    key: item.value,
    props: {
      // Astryx's `offset`, `--spacing-1`.
      sideOffset: 4,
      collisionPadding: LAYER_GUTTER,
      ...data.props,
      parentItem: item.value,
    },
    onEmit: data.onEmit,
    view: (submenu) =>
      withStyleX(elementOf(h, "div"), submenuStyles.wrapperContents).children(
        menu
          .item({
            element: submenu.submenuTrigger(
              actionLook(elementOf(h, "div"), size, {
                isDisabled: item.disabled === true,
                isOpen: submenu.open,
              }),
            ),
            value: item.value,
          })
          .children(
            ...rowContent(h, item, {
              value: data.value,
              icon: data.icon,
              description: data.description,
              endContent: withStyleX(
                elementOf(h, "span"),
                submenuStyles.caret,
              ).children(
                withThemeProps(
                  Icon(h, {
                    icon: "chevronRight",
                    size: "sm",
                    color: "secondary",
                    xstyle: submenuStyles.mirror,
                  }),
                  "dropdown-menu-indicator-icon",
                  {},
                ),
              ),
            }),
          ),
        submenu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              popoverPositionerStyles.base,
              submenuStyles.popover,
            ]),
          )
          .children(
            submenu
              .popup(
                withStyleX(
                  withThemeProps(elementOf(h, "div"), "dropdown-menu", {
                    presentation: "popover",
                  }),
                  [
                    submenuStyles.menu,
                    surfaceEdgeStyles.edgeKeepingFocus,
                    layerAnimations.end,
                  ],
                ),
              )
              .children(
                menuRows(h, submenu, data.props.items, data.items, size),
              ),
          ),
      ),
  });

/**
 * The menu's rows in Astryx's look: `options` in order, each row the kit
 * item of its `value`, or every kit item in `items` order when `options`
 * is left out.
 */
export const menuRows = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  items: readonly KitMenu.MenuItem[],
  options: readonly DropdownMenuOption<M>[] | undefined,
  size: MenuSize,
): View.Input<M> => {
  const byValue = new Map(items.map((item) => [item.value, item]));
  const row = (data: DropdownMenuItemData<M>, radio: boolean) => {
    const item = byValue.get(data.value);
    if (item === undefined) return null;
    return (
      radio
        ? radioRow(h, menu, item, data, size)
        : actionRow(h, menu, item, data, size)
    ).key(item.value);
  };
  const submenu = (data: DropdownMenuSubMenuData<M>) => {
    const item = byValue.get(data.value);
    return item === undefined ? null : submenuRow(h, menu, item, data, size);
  };
  return (options ?? items.map(({ value }) => ({ value }))).map(
    (option, index) =>
      isDivider(option)
        ? menu
            .separator(
              withThemeProps(
                withThemeProps(
                  withStyleX(elementOf(h, "div"), dividerStyles.root),
                  "divider",
                  { variant: "subtle", orientation: "horizontal" },
                ),
                "dropdown-menu-divider",
                {},
              ),
            )
            .key(`divider:${String(index)}`)
            .children(withStyleX(elementOf(h, "div"), dividerStyles.line))
        : isRadioGroup(option)
          ? menu
              .radioGroup(
                withStyleX(elementOf(h, "div"), radioGroupStyles.group),
              )
              .key(`radio-group:${String(index)}`)
              .attr("aria-label", option.label)
              .children(option.items.map((data) => row(data, true)))
          : isSubmenu(option)
            ? submenu(option)
            : row(option, false),
  );
};
