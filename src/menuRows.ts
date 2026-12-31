// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The rows `DropdownMenu` and `ContextMenu` share, their look ported from
 * Astryx 0.7.35 `DropdownMenu/DropdownMenuItem.tsx`,
 * `DropdownMenu/DropdownMenuCheckboxItem.tsx`,
 * `DropdownMenu/DropdownMenuRadioItem.tsx`,
 * `DropdownMenu/DropdownMenuGroup.tsx`,
 * `DropdownMenu/DropdownMenuDivider.tsx`,
 * `DropdownMenu/menuRowCorners.stylex.ts` and
 * `Divider/Divider.tsx`, and drawn with the kit menu's parts. A row with an
 * `href` is the kit's `linkItem`, an anchor, so Enter follows it. A `submenu`
 * row, its look from `DropdownMenu/DropdownMenuSubMenu.tsx`, opens another kit
 * `Menu` beside it, whose `open` the caller holds as it holds the menu's own.
 *
 * Astryx's rows are children. The kit takes its items as data, so the rows are
 * data too.
 *
 * A hold starts on an open menu row. The kit owns the opening gesture.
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
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as Html from "effect/ui/html/Html";
import type * as KitContextMenu from "effect/ui/kit/ContextMenu";
import * as KitMenu from "effect/ui/kit/Menu";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import { CheckboxIndicator } from "./CheckboxInput.ts";
import { drawerDropdown } from "./DropdownMenu.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import { indicatorOf } from "./indicators.ts";
import {
  cssSize,
  elementOf,
  isRenderable,
  layerGutter,
  type OmittedProps,
  relFor,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { densityStyles, itemStyles } from "./Item.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import {
  hasMenuPanel,
  keepsMenuFocus,
  menuPanel,
  menuPanelProps,
  type MenuPanelProps,
} from "./menuPanel.ts";
import { popoverPositionerStyles } from "./Popover.ts";
import type { Presentation } from "./popupPresentation.ts";
import { RadioIndicator } from "./RadioList.ts";
import { scopeOf } from "./scope.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type MenuSize = "sm" | "md" | "lg";

/** One row: the kit item of this `value`, with Astryx's look. */
export interface DropdownMenuItemData<M = never> {
  readonly value: string;
  /**
   * Drawn in place of the kit item's `label`, which typeahead still matches.
   * It names the row, so keep the same words in it, and no controls.
   */
  readonly label?: View.Input<M> | undefined;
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
  /**
   * Whether picking the row closes the menu. When left out, an action or a
   * link does, and a checkbox or a radio row does not.
   */
  readonly hasCloseOnSelect?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const DropdownMenuItemOmittedProps = {
  isDisabled: { rule: "kit-owns-it", reason: "The kit item's `disabled`." },
  onClick: {
    rule: "kit-owns-it",
    reason: "The menu's `Picked` event names the row by its `value`.",
  },
  ref: { rule: "react-runtime", reason: "A React ref." },
} satisfies OmittedProps;

export const DropdownMenuCheckboxItemOmittedProps = {
  isDisabled: { rule: "kit-owns-it", reason: "The kit item's `disabled`." },
  onChange: {
    rule: "kit-owns-it",
    reason: "The menu's `Picked` event, whose `checked` is the new state.",
  },
  ref: { rule: "react-runtime", reason: "A React ref." },
} satisfies OmittedProps;

export const DropdownMenuGroupOmittedProps = {
  children: { rule: "kit-owns-it", reason: "`items`, the group's rows." },
  className: { rule: "kit-owns-it", reason: "`xstyle` takes StyleX styles." },
  style: { rule: "kit-owns-it", reason: "`xstyle` takes StyleX styles." },
  ref: { rule: "react-runtime", reason: "A React ref." },
} satisfies OmittedProps;

export const DropdownMenuSubMenuOmittedProps = {
  isDisabled: { rule: "kit-owns-it", reason: "The kit item's `disabled`." },
  children: {
    rule: "kit-owns-it",
    reason: "`items` lays out the rows, since the kit takes them as data.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  delay: { rule: "kit-owns-it", reason: "The kit's `props.delay`." },
  hideDelay: { rule: "kit-owns-it", reason: "The kit's `props.closeDelay`." },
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
 * Astryx's `DropdownMenuCheckboxItem`: the kit's checkbox item of this
 * `value`, checked when its kit item has `checked: true`. `Picked` reports the
 * new state as `checked`.
 */
export interface DropdownMenuCheckboxItemData<M = never> extends Omit<
  DropdownMenuItemData<M>,
  "variant" | "href" | "target" | "rel"
> {
  readonly type: "checkbox";
}

/** Astryx's `DropdownMenuGroup`: rows under a title, which names the group. */
export interface DropdownMenuGroupData<M = never> {
  readonly type: "group";
  /** Drawn above the rows, and no control; a group without one has no name. */
  readonly title?: View.Input<M> | undefined;
  readonly items: readonly DropdownMenuOption<M>[];
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * The caller's own content between rows, such as a note or a skeleton. No key
 * reaches it, so it holds no control.
 */
export interface DropdownMenuContentData<M = never> {
  readonly type: "content";
  readonly content: View.Input<M>;
}

/**
 * Astryx's `DropdownMenuSubMenu`: the kit item of this `value`, which opens a
 * menu of its own beside it. `props` and `onEmit` are that menu's, the kit
 * `Menu`'s, and `items` lays out its rows.
 */
export interface DropdownMenuSubMenuData<M = never>
  extends
    Pick<
      DropdownMenuItemData<M>,
      "value" | "label" | "icon" | "description" | "xstyle"
    >,
    MenuPanelProps<M>,
    Pick<
      View.Child.Options<
        Omit<KitMenu.MenuProps, "parentItem">,
        KitMenu.MenuEvents,
        M
      >,
      "props" | "onEmit"
    > {
  readonly type: "submenu";
  /** Opens beside the row or shows the submenu in a sheet. Auto follows the parent. */
  readonly presentation?: Presentation | undefined;
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: readonly DropdownMenuOption<M>[] | undefined;
  /** The submenu's least width, `160px` by default. Numbers are pixels. */
  readonly menuWidth?: number | string | undefined;
  /**
   * Draws a spinner in place of the chevron, and says "Loading", while the
   * submenu's rows load.
   */
  readonly hasSpinner?: boolean | undefined;
  /** The `data-testid` of the submenu's `role="menu"` element. */
  readonly menuDataTestId?: string | undefined;
}

export type DropdownMenuOption<M = never> =
  | DropdownMenuItemData<M>
  | DropdownMenuCheckboxItemData<M>
  | DropdownMenuGroupData<M>
  | DropdownMenuContentData<M>
  | DropdownMenuSubMenuData<M>
  | DropdownMenuDividerData
  | DropdownMenuRadioGroupData<M>;

/** The kit parts a menu's rows are drawn with, a `Menu`'s or a `ContextMenu`'s. */
export type MenuRowParts = Pick<
  KitContextMenu.ContextMenuParts,
  | "item"
  | "linkItem"
  | "checkboxItem"
  | "separator"
  | "radioGroup"
  | "radioItem"
  | "group"
  | "groupLabel"
>;

const HOLD = Duration.millis(150);
const ROW = ".astryx-dropdown-menu-item";

export const TrackMenuPress = Mount.make(
  "AstryxMenu.TrackPress",
  {},
  (surface: HTMLElement) =>
    Effect.callback<never>(() => {
      const listeners = new AbortController();
      const { signal } = listeners;
      const doc = surface.ownerDocument;
      let timer: number | undefined;
      let finger: number | undefined;
      let held = false;
      let cancelled: number | undefined;
      let current: HTMLElement | undefined;

      const rowAt = (touch: Touch) => {
        const row = doc
          .elementFromPoint(touch.clientX, touch.clientY)
          ?.closest<HTMLElement>(ROW);
        return row &&
          surface.contains(row) &&
          !row.matches(
            ':disabled,[aria-disabled="true"],label:has(input:disabled)',
          )
          ? row
          : undefined;
      };
      const highlight = (row: HTMLElement | undefined) => {
        if (current) delete current.dataset.astryxPress;
        current = row;
        if (row) row.dataset.astryxPress = "on";
      };
      const clear = () => {
        window.clearTimeout(timer);
        finger = undefined;
        held = false;
        highlight(undefined);
        surface.style.removeProperty("--_menu-row-focus-paint");
        surface.style.removeProperty("--_menu-row-active-paint");
      };
      const cancel = () => {
        if (finger === undefined) return;
        cancelled = finger;
        clear();
      };
      doc.defaultView?.addEventListener("blur", cancel, { signal });
      doc.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length > 1) cancel();
          else cancelled = undefined;
        },
        { capture: true, passive: true, signal },
      );
      surface.addEventListener(
        "touchstart",
        (event) => {
          clear();
          const touch = event.touches[0];
          if (event.touches.length !== 1 || !touch || !rowAt(touch)) return;
          finger = touch.identifier;
          timer = window.setTimeout(() => {
            held = true;
            surface.style.setProperty("--_menu-row-focus-paint", "transparent");
            surface.style.setProperty(
              "--_menu-row-active-paint",
              "transparent",
            );
            highlight(rowAt(touch));
          }, Duration.toMillis(HOLD));
        },
        { signal, passive: true },
      );
      surface.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch" && finger !== undefined && !held)
            clear();
        },
        { signal },
      );
      surface.addEventListener(
        "touchmove",
        (event) => {
          const touch = event.changedTouches[0];
          if (!touch || touch.identifier !== finger) return;
          if (!held || !event.cancelable) {
            clear();
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          highlight(rowAt(touch));
        },
        { signal, passive: false },
      );
      surface.addEventListener(
        "touchend",
        (event) => {
          const touch = event.changedTouches[0];
          if (touch && touch.identifier === cancelled) {
            cancelled = undefined;
            if (event.cancelable) event.preventDefault();
            return;
          }
          if (!touch || touch.identifier !== finger) return;
          const pick = held && event.cancelable;
          clear();
          if (pick) {
            event.preventDefault();
            rowAt(touch)?.click();
          }
        },
        { signal, passive: false },
      );
      surface.addEventListener("touchcancel", clear, { signal });
      return Effect.sync(() => {
        listeners.abort();
        clear();
      });
    }),
);

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuItem.tsx`; `choiceRoot`
// is the `root` of `DropdownMenu/DropdownMenuCheckboxItem.tsx` and
// `DropdownMenu/DropdownMenuRadioItem.tsx`.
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
      // Not Astryx's: with a filter field, focus stays there.
      ":is([data-astryx-press]):is([data-astryx-press])":
        colorVars["--color-overlay-hover"],
      ":is([data-highlighted])": `var(--_menu-row-focus-paint, ${colorVars["--color-overlay-hover"]})`,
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
  choiceRoot: {
    width: "100%",
    color: colorVars["--color-text-primary"],
    backgroundColor: {
      default: "transparent",
      ":is([data-astryx-press]):is([data-astryx-press])":
        colorVars["--color-overlay-hover"],
      ":is([data-highlighted])": `var(--_menu-row-focus-paint, ${colorVars["--color-overlay-hover"]})`,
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

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuGroup.tsx`.
const groupStyles = stylex.create({
  heading: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
  },
});

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenuSubMenu.tsx` and
// `DropdownMenu/menuDirectionMirror.stylex.ts`.
const submenuStyles = stylex.create({
  surface: {
    maxInlineSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxInlineSize})`,
      `calc(${layerViewportInset.maxInlineSizeFallback})`,
    ),
    "--_dropdown-menu-radius": radiusVars["--radius-container"],
    "--_dropdown-menu-padding": spacingVars["--spacing-1"],
    borderRadius: "var(--_dropdown-menu-radius)",
    backgroundColor: colorVars["--color-background-popover"],
    boxShadow: shadowVars["--shadow-low"],
    opacity: 1,
    transitionProperty: "opacity",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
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
    padding: spacingVars["--spacing-1"],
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
  popoverCustomWidth: (width: string) => ({
    minWidth: width,
  }),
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

/** The row's icon, label, description and end content, in Item's cells. */
export const rowContent = <M>(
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
    withStyleX(elementOf(h, "span"), itemStyles.label).children(
      data.label ?? item.label,
    ),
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

const choiceRow = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  kind: "checkbox" | "radio",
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
      rowStyles.choiceRoot,
      rowSizeStyles[size],
      cornerStyles.root,
      isDisabled && rowStyles.disabled,
      data.xstyle,
    ],
  );
  const indicator = {
    state: isChecked ? "checked" : "unchecked",
    isDisabled,
    size: controlSize,
  } as const;
  const themed = indicatorOf(h, kind);
  const part = kind === "checkbox" ? menu.checkboxItem : menu.radioItem;
  return part({
    element,
    value: item.value,
    closeOnClick: data.hasCloseOnSelect,
  }).children(
    withStyleX(
      themed === undefined
        ? kind === "checkbox"
          ? CheckboxIndicator(h, indicator)
          : withThemeProps(
              RadioIndicator(h, indicator),
              "dropdown-menu-radio",
              {
                size: controlSize,
                checked: isChecked ? "checked" : undefined,
                disabled: isDisabled ? "disabled" : undefined,
              },
            )
        : elementOf(h, "span")
            .attr("aria-hidden", "true")
            .children(themed(h, indicator)),
      [rowStyles.marker, indicatorFit[controlSize]],
    ),
    ...rowContent(h, item, data),
  );
};

export const actionLook = <B extends Styled<B>>(
  element: B,
  size: MenuSize,
  state: {
    readonly isDisabled: boolean;
    readonly isDestructive?: boolean;
    readonly isLink?: boolean;
    readonly isOpen?: boolean;
    readonly xstyle: stylex.StyleXStyles | undefined;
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
      state.xstyle,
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
    xstyle: data.xstyle,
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
  parentFilterId?: string,
): View.Child<M> =>
  KitMenu.Menu(h, {
    key: item.value,
    props: {
      // Astryx's `offset`, `--spacing-1`.
      sideOffset: 4,
      ...menuPanelProps(data.props, data),
      collisionPadding: layerGutter(scopeOf(h), data.props.collisionPadding),
      parentItem: item.value,
      ...(data.presentation === "sheet" && { openOnHover: false }),
    },
    onEmit: data.onEmit,
    view: (submenu) => {
      const row = menu.item({
        element: submenu.submenuTrigger(
          actionLook(elementOf(h, "div"), size, {
            isDisabled: item.disabled === true,
            isOpen: submenu.open,
            xstyle: data.xstyle,
          }),
        ),
        value: item.value,
      });
      const surfaceLook = [
        submenuStyles.surface,
        surfaceEdgeStyles.edgeKeepingFocus,
        layerAnimations.end,
      ];
      const surface = withThemeProps(elementOf(h, "div"), "dropdown-menu", {
        presentation: "popover",
      }).onMount(TrackMenuPress());
      const filter =
        data.filterField === undefined ? undefined : submenu.input(h.input);
      const { rows, pinned } = menuPanelRows(
        h,
        submenu,
        menuPanelProps(data.props, data),
        data,
        size,
        filter?.elementAttrs.id,
      );
      const drawer = elementOf(h, "div");
      // BrowserHost dispatches only the innermost handler. The kit's Drawer still receives the DOM event.
      const submenuSheet =
        data.props.closeParentOnEsc === true
          ? drawer
          : drawer.on("keydown", () => undefined);
      return withStyleX(
        elementOf(h, "div"),
        submenuStyles.wrapperContents,
      ).children(
        row.children(
          ...rowContent(h, item, {
            value: data.value,
            label: data.label,
            icon: data.icon,
            description: data.description,
            endContent: withStyleX(
              elementOf(h, "span"),
              submenuStyles.caret,
            ).children(
              data.hasSpinner === true
                ? Spinner(h, { size: "sm" })
                : withThemeProps(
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
        // Screen readers announce only changes made after a live region is in
        // the page.
        data.hasSpinner !== undefined &&
          VisuallyHidden(h, { as: "div" })
            .attr("role", "status")
            .children(data.hasSpinner && "Loading"),
        data.presentation === "sheet"
          ? submenuSheet.children(
              drawerDropdown(
                h,
                {
                  ...data,
                  props: {
                    ...data.props,
                    triggerId:
                      data.props.triggerId ??
                      parentFilterId ??
                      row.elementAttrs.id,
                  },
                  button: { label: item.label },
                  renderTrigger: () => null,
                },
                size,
              ),
            )
          : submenu
              .positioner(
                withStyleX(elementOf(h, "div"), [
                  layerTextReset.reset,
                  popoverPositionerStyles.base,
                  data.menuWidth === undefined
                    ? submenuStyles.popover
                    : submenuStyles.popoverCustomWidth(cssSize(data.menuWidth)),
                ]),
              )
              .children(
                hasMenuPanel(data)
                  ? withStyleX(surface, surfaceLook).children(
                      menuPanel(h, submenu, data, {
                        list: elementOf<M, "div">(h, "div").attr(
                          "data-testid",
                          data.menuDataTestId,
                        ),
                        listXstyle: submenuStyles.menu,
                        filter,
                        rows,
                        pinned,
                      }),
                    )
                  : submenu
                      .popup(
                        withStyleX(surface, [submenuStyles.menu, surfaceLook]),
                      )
                      .attr("data-testid", data.menuDataTestId)
                      .children(rows),
              ),
      );
    },
  });

const dividerRow = <M>(h: Html.H<M>, menu: MenuRowParts) =>
  menu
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
    .children(withStyleX(elementOf(h, "div"), dividerStyles.line));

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
  keyPrefix = "",
  filterId?: string,
): View.Input<M> => {
  const byValue = new Map(items.map((item) => [item.value, item]));
  const choice = (
    kind: "checkbox" | "radio",
    data: DropdownMenuItemData<M>,
  ) => {
    const item = byValue.get(data.value);
    return item === undefined
      ? null
      : choiceRow(h, menu, kind, item, data, size).key(item.value);
  };
  const draw = (
    option: DropdownMenuOption<M>,
    key: string,
  ): View.Content<M> | null => {
    if (!("type" in option)) {
      const item = byValue.get(option.value);
      return item === undefined
        ? null
        : actionRow(h, menu, item, option, size).key(item.value);
    }
    switch (option.type) {
      case "divider": {
        return dividerRow(h, menu).key(`divider:${key}`);
      }
      case "content": {
        return keepsMenuFocus(elementOf<M, "div">(h, "div"))
          .key(`content:${key}`)
          .children(option.content);
      }
      case "checkbox": {
        return choice("checkbox", option);
      }
      case "radio-group": {
        return menu
          .radioGroup(withStyleX(elementOf(h, "div"), radioGroupStyles.group))
          .key(`radio-group:${key}`)
          .attr("aria-label", option.label)
          .children(option.items.map((data) => choice("radio", data)));
      }
      case "group": {
        const hasTitle = isRenderable(option.title);
        const group = menu
          .group({
            element: withStyleX(elementOf(h, "div"), [option.xstyle]),
            group: key,
          })
          .key(`group:${key}`);
        return (
          hasTitle ? group : group.attr("aria-labelledby", undefined)
        ).children(
          hasTitle &&
            menu
              .groupLabel({
                element: withStyleX(
                  withThemeProps(
                    elementOf(h, "div"),
                    "dropdown-menu-section-heading",
                    {},
                  ),
                  groupStyles.heading,
                ),
                group: key,
              })
              .children(option.title),
          option.items.map((inner, index) =>
            draw(inner, `${key}.${String(index)}`),
          ),
        );
      }
      case "submenu": {
        const item = byValue.get(option.value);
        return item === undefined
          ? null
          : submenuRow(h, menu, item, option, size, filterId);
      }
    }
  };
  return (options ?? items.map(({ value }) => ({ value }))).map(
    (option, index) => draw(option, `${keyPrefix}${String(index)}`),
  );
};

const valuesOf = <M>(
  options: readonly DropdownMenuOption<M>[],
): readonly string[] =>
  options.flatMap((option) =>
    "value" in option
      ? [option.value]
      : "items" in option
        ? valuesOf(option.items)
        : [],
  );

/** `options` and the rows in their groups that `isKept` keeps. */
const keepRows = <M>(
  options: readonly DropdownMenuOption<M>[],
  isKept: (option: DropdownMenuOption<M>) => boolean,
): readonly DropdownMenuOption<M>[] =>
  options
    .filter(isKept)
    .map((option) =>
      "type" in option && option.type === "group"
        ? { ...option, items: keepRows(option.items, isKept) }
        : option,
    );

const isDivider = <M>(option: DropdownMenuOption<M>) =>
  "type" in option && option.type === "divider";

/**
 * A menu's rows, split into the scrolling `rows` and the `pinned` footer rows.
 */
export const menuPanelRows = <M>(
  h: Html.H<M>,
  menu: MenuRowParts,
  props: Pick<KitMenu.MenuProps, "items" | "query" | "filter">,
  {
    items,
    footerItems = [],
  }: {
    readonly items?: readonly DropdownMenuOption<M>[] | undefined;
    readonly footerItems?: readonly DropdownMenuOption<M>[] | undefined;
  },
  size: MenuSize,
  filterId?: string,
) => {
  const pinnedValues = new Set(valuesOf(footerItems));
  const isFiltering =
    props.filter !== null && (props.query ?? "").trim() !== "";
  const draw = (
    options: readonly DropdownMenuOption<M>[],
    keyPrefix?: string,
  ) =>
    menuRows(
      h,
      menu,
      props.items,
      isFiltering ? keepRows(options, (option) => !isDivider(option)) : options,
      size,
      keyPrefix,
      filterId,
    );
  return {
    rows: draw(
      keepRows(
        items ?? props.items.map(({ value }) => ({ value })),
        (option) => !("value" in option && pinnedValues.has(option.value)),
      ),
    ),
    pinned: draw(footerItems, "pinned."),
  };
};
