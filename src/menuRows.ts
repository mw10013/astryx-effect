// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The rows `DropdownMenu` and `ContextMenu` share, their look ported from
 * Astryx 0.7.19 `DropdownMenu/DropdownMenuItem.tsx`,
 * `DropdownMenu/DropdownMenuRadioItem.tsx`,
 * `DropdownMenu/DropdownMenuDivider.tsx`,
 * `DropdownMenu/menuRowCorners.stylex.ts`, `Item/Item.tsx`,
 * `Divider/Divider.tsx` and `Indicator/RadioIndicator.tsx`, and drawn with the kit menu's `item`,
 * `radioGroup`, `radioItem` and `separator` parts. A row with an `href` is
 * the kit's `linkItem`, an anchor, so Enter follows it.
 *
 * Left out: a row's submenu; a section of rows under a title; the radio's
 * hover tint; the press feedback a held finger paints.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as KitContextMenu from "effect/ui/kit/ContextMenu";
import type * as KitMenu from "effect/ui/kit/Menu";
import type * as View from "effect/ui/View";

import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import {
  elementOf,
  type OmittedProps,
  relFor,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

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

export type DropdownMenuOption<M = never> =
  | DropdownMenuItemData<M>
  | DropdownMenuDividerData
  | DropdownMenuRadioGroupData<M>;

/** The kit parts a menu's rows are drawn with, a `Menu`'s or a `ContextMenu`'s. */
export type MenuRowParts = Pick<
  KitContextMenu.ContextMenuParts,
  "item" | "linkItem" | "separator" | "radioGroup" | "radioItem"
>;

// Copied from Astryx 0.7.19 `Item/Item.tsx`.
const itemStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    "--_item-inset-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_item-inset-inline)",
    "--_item-marker-room": "0px",
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
    borderRadius: radiusVars["--radius-element"],
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast-min"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
  },
  disabledContent: {
    opacity: 0.5,
  },
  label: {
    color: `var(--_item-label-color, ${colorVars["--color-text-primary"]})`,
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  description: {
    color: `var(--_item-description-color, ${colorVars["--color-text-secondary"]})`,
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  singleTruncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  startContent: {
    flex: "0 0 auto",
    display: "flex",
  },
  linkRoot: {
    color: "inherit",
    textDecoration: "none",
  },
  endContent: {
    flex: "0 0 auto",
    display: "flex",
    marginInlineStart: "auto",
  },
});

// Copied from Astryx 0.7.19 `DropdownMenu/DropdownMenuItem.tsx`; `radioRoot`
// is `DropdownMenu/DropdownMenuRadioItem.tsx`'s `root`.
const rowStyles = stylex.create({
  root: {
    boxSizing: "border-box",
    width: "100%",
    paddingBlock: spacingVars["--spacing-2"],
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

// Copied from Astryx 0.7.19 `DropdownMenu/DropdownMenuItem.tsx`.
const rowSizeStyles = stylex.create({
  sm: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-1-5"],
  },
  lg: {},
});

const corner = (logical: string, physical: string) =>
  `max(0px, calc(var(--_dropdown-menu-radius-${logical}, var(--_dropdown-menu-radius-${physical}, var(--_dropdown-menu-radius, ${spacingVars["--spacing-2"]}))) - var(--_dropdown-menu-padding, ${spacingVars["--spacing-1"]})))`;

// Copied from Astryx 0.7.19 `DropdownMenu/menuRowCorners.stylex.ts`.
const cornerStyles = stylex.create({
  root: {
    borderStartStartRadius: {
      default: corner("start-start", "top-left"),
      ":dir(rtl)": corner("start-start", "top-right"),
    },
    borderStartEndRadius: {
      default: corner("start-end", "top-right"),
      ":dir(rtl)": corner("start-end", "top-left"),
    },
    borderEndStartRadius: {
      default: corner("end-start", "bottom-left"),
      ":dir(rtl)": corner("end-start", "bottom-right"),
    },
    borderEndEndRadius: {
      default: corner("end-end", "bottom-right"),
      ":dir(rtl)": corner("end-end", "bottom-left"),
    },
  },
});

// Copied from Astryx 0.7.19 `DropdownMenu/DropdownMenuRadioGroup.tsx`.
const radioGroupStyles = stylex.create({
  group: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
});

// Copied from Astryx 0.7.19 `Divider/Divider.tsx`, a horizontal subtle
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

// Copied from Astryx 0.7.19 `Indicator/RadioIndicator.tsx`, without the
// tint a hovered row gives it.
const radioStyles = stylex.create({
  circle: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderRadius: "50%",
    transitionProperty: "background-color, border-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  unchecked: {
    borderColor: colorVars["--color-border-control"],
    backgroundColor: colorVars["--color-background-surface"],
  },
  checked: {
    borderColor: colorVars["--color-accent"],
    backgroundColor: colorVars["--color-accent"],
  },
  disabled: {
    opacity: 0.5,
    borderColor: colorVars["--color-border"],
  },
  disabledUnchecked: {
    backgroundColor: colorVars["--color-background-muted"],
  },
  dot: {
    borderRadius: "50%",
    backgroundColor: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "CanvasText",
    },
  },
});

const share = (s: string) =>
  `calc((100% + 2 * ${borderVars["--border-width"]}) * ${s})`;
const ROUND = "@supports (width: round(1px, 1px))";

const radioSizeStyles = stylex.create({
  sm: { width: 20, height: 20 },
  md: { width: 24, height: 24 },
});

const dotSizeStyles = stylex.create({
  sm: {
    width: {
      default: share("8 / 20"),
      [ROUND]: `round(${share("8 / 20")}, 1px)`,
    },
    height: {
      default: share("8 / 20"),
      [ROUND]: `round(${share("8 / 20")}, 1px)`,
    },
  },
  md: {
    width: {
      default: share("10 / 24"),
      [ROUND]: `round(${share("10 / 24")}, 1px)`,
    },
    height: {
      default: share("10 / 24"),
      [ROUND]: `round(${share("10 / 24")}, 1px)`,
    },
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

/** Astryx's `isRenderable`: nothing, a boolean and `""` draw nothing. */
const isRenderable = (input: unknown): boolean =>
  input !== undefined &&
  input !== null &&
  typeof input !== "boolean" &&
  input !== "" &&
  !(Array.isArray(input) && input.length === 0);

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
    : withStyleX(elementOf(h, "span"), itemStyles.endContent)
        .attr("aria-hidden", "true")
        .children(data.endContent),
];

const ROW_BASE = [
  itemStyles.root,
  itemStyles.balanced,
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
      cornerStyles.root,
      isDisabled && rowStyles.disabled,
    ],
  );
  return menu.radioItem({ element, value: item.value }).children(
    withStyleX(
      withThemeProps(
        withThemeProps(elementOf(h, "span"), "radio-indicator", {
          size: controlSize,
          checked: isChecked ? "checked" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        }),
        "dropdown-menu-radio",
        {
          size: controlSize,
          checked: isChecked ? "checked" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ),
      [
        radioStyles.circle,
        radioSizeStyles[controlSize],
        isChecked ? radioStyles.checked : radioStyles.unchecked,
        isDisabled && radioStyles.disabled,
        isDisabled && !isChecked && radioStyles.disabledUnchecked,
        rowStyles.marker,
      ],
    )
      .attr("aria-hidden", "true")
      .children(
        isChecked
          ? withStyleX(
              withThemeProps(elementOf(h, "span"), "radio-indicator-dot", {}),
              [radioStyles.dot, dotSizeStyles[controlSize]],
            )
          : null,
      ),
    ...rowContent(h, item, data),
  );
};

const actionRow = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  item: KitMenu.MenuItem,
  data: DropdownMenuItemData<M>,
  size: MenuSize,
) => {
  const isDestructive = data.variant === "destructive";
  const isDisabled = item.disabled === true;
  const look = <B extends Styled<B>>(element: B): B =>
    withStyleX(
      withThemeProps(
        withThemeProps(element, "item", {
          density: "balanced",
          align: "center",
        }),
        "dropdown-menu-item",
        { size, variant: isDestructive ? "destructive" : undefined },
      ),
      [
        ...ROW_BASE,
        data.href !== undefined && itemStyles.linkRoot,
        rowStyles.root,
        cornerStyles.root,
        rowSizeStyles[size],
        isDestructive && rowStyles.destructive,
        isDisabled && rowStyles.disabled,
      ],
    );
  const closeOnClick = data.hasCloseOnSelect ?? true;
  const row =
    data.href === undefined
      ? menu.item({
          element: look(elementOf(h, "div")),
          value: item.value,
          closeOnClick,
        })
      : menu.linkItem({
          element: look(elementOf(h, "a"))
            .attr("href", isDisabled ? undefined : data.href)
            .attr("target", isDisabled ? undefined : data.target)
            .attr("rel", isDisabled ? undefined : relFor(data.target, data.rel))
            .attr("draggable", "false"),
          value: item.value,
          closeOnClick,
        });
  return row.children(...rowContent(h, item, data));
};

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
) => {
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
          : row(option, false),
  );
};
