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
 * own beside it, or replaces the action list in a bottom sheet.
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
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as KitMenu from "effect/ui/kit/Menu";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { Button, type ButtonLookProps } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  cssSize,
  type ElementOf,
  elementOf,
  layerGutter,
  type OmittedProps,
  relFor,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { LOCALE } from "./locale.ts";
import {
  hasMenuPanel,
  menuPanel,
  menuPanelProps,
  type MenuPanelProps,
} from "./menuPanel.ts";
import {
  actionLook,
  type DropdownMenuOption,
  type DropdownMenuSubMenuData,
  menuPanelRows,
  type MenuSize,
  rowContent,
  TrackMenuPress,
} from "./menuRows.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import {
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationSheetClosed,
  type PresentationTrigger,
} from "./popupPresentation.ts";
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
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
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
const anchoredDropdown = <M, R = never>(
  h: Html.H<M>,
  props: DropdownMenuProps<M, R>,
  size: MenuSize,
  focusTrigger?: PresentationTrigger,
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
      const trigger =
        focusTrigger === undefined
          ? menu.trigger
          : View.wrapPart(
              menu.trigger,
              <B extends View.PartTarget<"button">>({
                element,
                ...opts
              }: { readonly element: B } & KitMenu.MenuTriggerOptions) =>
                menu.trigger({ ...opts, element: focusTrigger(element) as B }),
            );
      const listXstyle = [styles.dropdown, maxHeight];
      const filter =
        props.filterField === undefined ? undefined : menu.input(h.input);
      const { rows, pinned } = menuPanelRows(
        h,
        menu,
        menuPanelProps(props.props, props),
        props,
        size,
        filter?.elementAttrs.id,
      );
      return withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        props.renderTrigger === undefined
          ? builtInTrigger(h, props, { ...menu, trigger })
          : props.renderTrigger({ trigger, open: menu.open }),
        menu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              popoverPositionerStyles.base,
            ]),
          )
          .children(
            surface.onMount(TrackMenuPress()).children(
              hasMenuPanel(props)
                ? menuPanel(h, menu, props, {
                    list: element,
                    listXstyle,
                    maxHeight,
                    filter,
                    rows,
                    pinned,
                  })
                : menu.popup(withStyleX(element, listXstyle)).children(rows),
            ),
          ),
      );
    },
  });

const MenuSheetMessage = UiSchema.TaggedEnum({
  Opened: { triggerId: Schema.NullOr(Schema.String) },
  Closed: { reason: KitDrawer.DrawerDismissReason },
  Settled: { open: Schema.Boolean },
  Entered: { value: Schema.String },
  Back: {},
  SubmenusChanged: { previous: Schema.Array(Schema.Array(Schema.String)) },
  ClosedRoot: {},
  Queried: { query: Schema.String },
  Picked: {
    value: Schema.String,
    checked: Schema.optional(Schema.Boolean),
    close: Schema.Boolean,
  },
});
const MenuSheetEvents = UiSchema.TaggedEnum({
  MenuEvent: { event: KitMenu.MenuEvents, path: Schema.Array(Schema.String) },
});
const PageFocus = Html.ref("DropdownMenu.sheetPage", "button");

const openPath = (
  path: readonly string[],
  open: readonly (readonly string[])[],
) =>
  path.slice(
    0,
    path.findLastIndex((_, index) =>
      open.some(
        (candidate) =>
          candidate.length === index + 1 &&
          candidate.every((value, part) => value === path[part]),
      ),
    ) + 1,
  );

const pageEvent = (path: readonly string[], event: KitMenu.MenuEvents) =>
  MenuSheetEvents.MenuEvent({ path, event });

const backEvent = (path: readonly string[], reason: KitMenu.MenuChangeReason) =>
  pageEvent(path, KitMenu.MenuEvents.RequestedClose({ reason }));

const DrawerMenu = Html.component({
  name: "AstryxDrawerMenu",
  props: Schema.Struct({
    ...KitDrawer.DrawerProps.fields,
    openSubmenus: Schema.Array(Schema.Array(Schema.String)),
    tracksPresentation: Schema.Boolean,
  }),
  model: Schema.Struct({
    path: Schema.Array(Schema.String),
    focus: Schema.NullOr(Schema.String),
  }),
  message: MenuSheetMessage,
  reads: { presentation: { provider: PresentationKey, optional: true } },
  events: MenuSheetEvents,
  restore: false,
}).make({
  init: () => ({ path: [], focus: null }),
  onPropsChange: (props, previous) =>
    !props.open && previous.open
      ? MenuSheetMessage.ClosedRoot()
      : MenuSheetMessage.SubmenusChanged({ previous: previous.openSubmenus }),
  update: {
    Opened: ($, { triggerId }) =>
      $.set({ path: [], focus: null }).emit(
        MenuSheetEvents.MenuEvent({
          path: [],
          event: KitMenu.MenuEvents.RequestedOpen({
            triggerId,
            reason: "trigger-press",
          }),
        }),
      ),
    Closed: ($, { reason }) => {
      const path = openPath($.model.path, $.props.openSubmenus);
      if (reason === "escape-key" && path.length > 0) {
        return $.emit(backEvent(path, reason));
      }
      return $.emit(
        MenuSheetEvents.MenuEvent({
          path: [],
          event: KitMenu.MenuEvents.RequestedClose({
            reason:
              reason === "swipe" ||
              reason === "close-watcher" ||
              reason === "close-press"
                ? "none"
                : reason,
          }),
        }),
      );
    },
    Settled: ($, { open }) => {
      const next = $.emit(pageEvent([], KitMenu.MenuEvents.Settled({ open })));
      return !open && $.props.tracksPresentation
        ? next.send(PresentationKey, presentationSheetClosed())
        : next;
    },
    Entered: ($, { value }) => {
      const path = [...openPath($.model.path, $.props.openSubmenus), value];
      const step = $.set({ path, focus: null }).emit(
        pageEvent(
          path,
          KitMenu.MenuEvents.RequestedOpen({
            reason: "trigger-press",
            triggerId: null,
          }),
        ),
      );
      return openPath(path, $.props.openSubmenus).length === path.length
        ? step.run(
            HtmlCommand.Focus.make({ ref: PageFocus }).pipe(Command.asNoop),
          )
        : step;
    },
    Back: ($) =>
      $.emit(backEvent(openPath($.model.path, $.props.openSubmenus), "none")),
    SubmenusChanged: ($, { previous }) => {
      const before = openPath($.model.path, previous);
      const path = openPath($.model.path, $.props.openSubmenus);
      if (path.length === before.length) return $.model;
      return $.set({
        path,
        focus:
          before.length > path.length ? (before[path.length] ?? null) : null,
      }).run(HtmlCommand.Focus.make({ ref: PageFocus }).pipe(Command.asNoop));
    },
    ClosedRoot: ($) => $.set({ path: [], focus: null }),
    Queried: ($, { query }) =>
      $.emit(
        MenuSheetEvents.MenuEvent({
          path: openPath($.model.path, $.props.openSubmenus),
          event: KitMenu.MenuEvents.RequestedQuery({
            query,
            reason: "input-change",
          }),
        }),
      ),
    Picked: ($, { value, checked, close }) => {
      const path = openPath($.model.path, $.props.openSubmenus);
      const picked = $.emit(
        pageEvent(path, KitMenu.MenuEvents.Picked({ value, checked })),
      );
      if (!close) return picked;
      let step = picked;
      for (let depth = path.length; depth >= 0; depth--) {
        step = step.emit(backEvent(path.slice(0, depth), "item-press"));
      }
      return step;
    },
  },
  parts: (p, model) =>
    p.child(KitDrawer.Drawer, {
      props: p.props,
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          MenuSheetMessage.Opened({ triggerId }),
        RequestedClose: ({ reason }) => MenuSheetMessage.Closed({ reason }),
        Settled: ({ open }) => MenuSheetMessage.Settled({ open }),
        Snapped: () => undefined,
      },
      parts: (sheet) => ({
        sheet,
        path: openPath(model.path, p.props.openSubmenus),
        back: p.part("button", (b) =>
          (model.focus === null ? b.ref(PageFocus) : b).on(
            "click",
            MenuSheetMessage.Back(),
          ),
        ),
        drill: p.part("button", (b, value: string) =>
          (model.focus === value ? b.ref(PageFocus) : b).on(
            "click",
            MenuSheetMessage.Entered({ value }),
          ),
        ),
        filter: p.part("input", (b) =>
          b.on("input", ({ value }) =>
            MenuSheetMessage.Queried({ query: value }),
          ),
        ),
        choice: p.part(
          "input",
          (b, value: string, checked: boolean, close: boolean) =>
            b.on("change", MenuSheetMessage.Picked({ value, checked, close })),
        ),
        id: p.id("choice"),
        pick: p.part(
          ["button", "a"],
          (b, value: string, checked: boolean | undefined, close: boolean) =>
            b.on("click", MenuSheetMessage.Picked({ value, checked, close })),
        ),
      }),
    }),
});

const subMenuAt = <M>(
  options: DropdownMenuProps<M, unknown>,
  path: readonly string[],
) => {
  const find = (
    rows: readonly DropdownMenuOption<M>[],
    value: string,
  ): DropdownMenuSubMenuData<M> | undefined => {
    for (const row of rows) {
      if (!("type" in row)) continue;
      if (row.type === "submenu" && row.value === value) return row;
      if (row.type === "group") {
        const child = find(row.items, value);
        if (child !== undefined) return child;
      }
    }
  };
  let child: ReturnType<typeof find>;
  let rows = [...(options.items ?? []), ...(options.footerItems ?? [])];
  for (const value of path) {
    child = find(rows, value);
    if (child === undefined) return;
    rows = [...(child.items ?? []), ...(child.footerItems ?? [])];
  }
  return child;
};

const openSubmenus = <M>(
  rows: readonly DropdownMenuOption<M>[],
  prefix: readonly string[] = [],
): readonly (readonly string[])[] =>
  rows.flatMap((row) => {
    if (!("type" in row)) return [];
    if (row.type === "group") return openSubmenus(row.items, prefix);
    if (row.type !== "submenu" || !row.props.open) return [];
    const path = [...prefix, row.value];
    return [
      path,
      ...openSubmenus([...(row.items ?? []), ...(row.footerItems ?? [])], path),
    ];
  });

export const drawerDropdown = <M, R>(
  h: Html.H<M>,
  options: DropdownMenuProps<M, R>,
  size: MenuSize,
  tracksPresentation = false,
): View.Child<M, Types.NoInfer<R>> => {
  const drawerProps = {
    open: options.props.open,
    id: options.props.id,
    finalFocus: options.props.finalFocus,
    holdExit: options.props.holdExit,
    triggerId: options.props.triggerId,
    swipeDirection: "down" as const,
    virtualKeyboard: true,
  };
  const label = options.button?.label ?? "Menu";
  return DrawerMenu<M, R>(h, {
    key: options.key,
    props: {
      ...drawerProps,
      tracksPresentation,
      openSubmenus: openSubmenus([
        ...(options.items ?? []),
        ...(options.footerItems ?? []),
      ]),
    },
    onEmit: ({ event, path }) => {
      const emit = (subMenuAt(options, path) ?? options).onEmit;
      if (typeof emit === "function") return emit(event);
      switch (event._tag) {
        case "RequestedOpen": {
          return emit?.RequestedOpen(event);
        }
        case "RequestedClose": {
          return emit?.RequestedClose(event);
        }
        case "Picked": {
          return emit?.Picked(event);
        }
        case "Highlighted": {
          return emit?.Highlighted(event);
        }
        case "RequestedQuery": {
          return emit?.RequestedQuery(event);
        }
        case "Settled": {
          return emit?.Settled(event);
        }
      }
    },
    view: ({ sheet, path, back, drill, pick, filter, choice, id }) => {
      const page = subMenuAt(options, path) ?? options;
      const query = page.filterField?.query ?? page.props.query ?? "";
      const mode =
        page.props.filter === null ? null : (page.props.filter ?? "contains");
      const matches =
        mode === null || query === ""
          ? page.props.items
          : page.props.items.filter((item) =>
              KitMenu.menuFilter({ locale: page.props.locale ?? LOCALE })[mode](
                item.label,
                query,
              ),
            );
      const list = new Map(matches.map((item) => [item.value, item]));
      const rows = (
        items: readonly DropdownMenuOption<M>[],
        prefix: string,
        radioName?: string,
      ): View.Children<M, never> =>
        items.map((row, index) => {
          const key = `${prefix}:${String(index)}`;
          if ("type" in row) {
            switch (row.type) {
              case "divider": {
                return h.hr.key(key);
              }
              case "content": {
                return elementOf(h, "div").key(key).children(row.content);
              }
              case "group": {
                const children = rows(row.items, key);
                return children.some(Boolean)
                  ? elementOf(h, "div").key(key).children(row.title, children)
                  : null;
              }
              case "radio-group": {
                const children = rows(row.items, key, `${id}-${key}`);
                return children.some(Boolean)
                  ? elementOf(h, "div")
                      .key(key)
                      .attrs({
                        role: "group",
                        "aria-label": row.label,
                      })
                      .children(children)
                  : null;
              }
              case "checkbox":
              case "submenu": {
                break;
              }
            }
          }
          const item = list.get(row.value);
          if (item === undefined) return null;
          const isDisabled =
            item.disabled === true ||
            page.props.disabled === true ||
            ("type" in row &&
              row.type === "submenu" &&
              row.props.disabled === true);
          const hasLink = "href" in row && row.href !== undefined;
          const look = {
            isDisabled,
            isLink: hasLink,
            isDestructive: "variant" in row && row.variant === "destructive",
            xstyle: row.xstyle,
          };
          const button = actionLook(
            elementOf(h, "button").attr("type", "button").disabled(isDisabled),
            size,
            look,
          );
          if ("type" in row && row.type === "submenu") {
            if (row.presentation === "popover") {
              return anchoredDropdown(
                h,
                {
                  ...row,
                  key: item.value,
                  hasChevron: false,
                  props: {
                    ...row.props,
                    disabled: isDisabled || row.props.disabled === true,
                  },
                  renderTrigger: ({ trigger }) =>
                    trigger({ element: button }).children(
                      rowContent(h, item, {
                        ...row,
                        endContent: Icon(h, {
                          icon: "chevronRight",
                          size: "sm",
                        }),
                      }),
                    ),
                },
                size,
              );
            }
            return drill(button, item.value)
              .key(item.value)
              .children(
                rowContent(h, item, {
                  ...row,
                  endContent: Icon(h, { icon: "chevronRight", size: "sm" }),
                }),
              );
          }
          const checked =
            radioName === undefined
              ? "type" in row && row.type === "checkbox"
                ? !item.checked
                : undefined
              : true;
          const close = row.hasCloseOnSelect ?? checked === undefined;
          if (checked !== undefined) {
            return actionLook(elementOf(h, "label"), size, look)
              .key(item.value)
              .children(
                choice(
                  h.input
                    .attrs({
                      type: radioName === undefined ? "checkbox" : "radio",
                      name: radioName,
                    })
                    .disabled(isDisabled)
                    .checked(item.checked === true),
                  item.value,
                  checked,
                  close,
                ),
                rowContent(h, item, row),
              );
          }
          if (hasLink && !isDisabled) {
            return pick(
              actionLook(elementOf(h, "a"), size, look).attrs({
                href: row.href,
                target: row.target,
                rel: relFor(row.target, row.rel),
              }),
              item.value,
              undefined,
              close,
            )
              .key(item.value)
              .children(rowContent(h, item, row));
          }
          return pick(button, item.value, undefined, close)
            .key(item.value)
            .children(rowContent(h, item, row));
        });
      const trigger: DropdownMenuTriggerParts = {
        open: options.props.open,
        trigger: sheetButtonTrigger(sheet.trigger, options.props.disabled),
      };
      return bottomSheetView(
        h,
        { props: drawerProps, label, height: "hug" },
        sheet,
        () =>
          withThemeProps(
            options.element ?? elementOf(h, "div"),
            "dropdown-menu",
            {
              presentation: "bottom-sheet",
            },
          )
            .onMount(TrackMenuPress())
            .style({ display: "flex", flexDirection: "column" })
            .children(
              path.length > 0 &&
                Button(h, {
                  label: "Back",
                  size,
                  variant: "ghost",
                  element: back(elementOf(h, "button")),
                }),
              path.length > 0 &&
                "label" in page &&
                elementOf(h, "div").children(page.label),
              page.header,
              page.filterField !== undefined &&
                filter(
                  h.input
                    .attrs({
                      type: "search",
                      "aria-label": page.filterField.label,
                      placeholder: page.filterField.placeholder,
                      enterkeyhint: "search",
                    })
                    .value(query),
                ),
              page.filterField !== undefined &&
                list.size === 0 &&
                (page.filterField.emptyText ?? "No results found"),
              rows(
                page.items ??
                  page.props.items
                    .filter(
                      ({ value }) =>
                        !page.footerItems?.some(
                          (row) => "value" in row && row.value === value,
                        ),
                    )
                    .map(({ value }) => ({ value })),
                "rows",
              ),
              page.footerItems !== undefined &&
                rows(page.footerItems, "footer"),
              page.footer,
            ),
        options.renderTrigger === undefined
          ? () => builtInTrigger(h, options, trigger)
          : () => options.renderTrigger?.(trigger),
      );
    },
  });
};

export const dropdownMenuOfSize = <M, R = never>(
  h: Html.H<M>,
  props: DropdownMenuProps<M, R>,
  size: MenuSize,
): View.Child<M, Types.NoInfer<R>> =>
  props.presentation === undefined || props.presentation === "popover"
    ? anchoredDropdown(h, props, size)
    : popupPresentation<M, R>(
        h,
        props.key,
        {
          presentation: props.presentation,
          open: props.props.open,
          waitForSheet: true,
          restoreButtonFocus: props.props.finalFocus !== false,
        },
        (surface, _initiallyOpen, trigger) =>
          surface === "sheet"
            ? drawerDropdown(h, props, size, true)
            : anchoredDropdown(h, props, size, trigger),
      );
