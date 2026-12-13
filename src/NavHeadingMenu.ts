// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `NavHeadingMenu` and `NavHeadingMenuItem`, their look ported from
 * Astryx 0.7.23 `NavMenu/NavHeadingMenu.tsx` and
 * `NavMenu/NavHeadingMenuItem.tsx`, and the popover a `SideNavHeading` or a
 * `TopNavHeading` opens them in, from `SideNav/SideNavHeading.tsx`,
 * `TopNav/TopNavHeading.tsx` and `Popover/usePopover.tsx`, drawn on the
 * kit's `Menu`.
 *
 * A heading takes the menu as data, `NavHeadingMenuProps`, as `DropdownMenu`
 * takes its rows: the kit draws the rows with its own parts, so it lists
 * them. Each row is a link, the kit's `linkItem`, and a `divider` draws a
 * rule. The behavior is the kit's, as `effect/ui/kit/Menu` documents it: the
 * keyboard, the typeahead, the pointer, the hover open and the placement. No
 * caller decides when a heading's menu opens, so it holds `open` in its own
 * Model and grants every request, as `TabMenu` does.
 *
 * The open panel covers the heading and repeats it, a button that closes the
 * menu, above the rows, as Astryx's does.
 *
 * Left out: a row's `onClick`, so every row is a link (see
 * `NavHeadingMenuItemOmittedProps`); custom content between the rows; the
 * press model where a held pointer slides across the rows; the touch-action
 * a scrolling menu takes.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  colorVars,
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
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitMenu from "effect/ui/kit/Menu";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Divider } from "./Divider.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Text } from "./Text.ts";

export type NavHeadingMenuSize = "sm" | "md" | "lg";

// Copied from Astryx 0.7.23 `NavMenu/NavHeadingMenu.tsx`.
const menuStyles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
  },
  minWidth: (minWidth: string) => ({ minWidth }),
});

const menuSizeStyles = stylex.create({
  sm: { minWidth: 160 },
  md: { minWidth: 200 },
  lg: { minWidth: 240 },
});

// Copied from Astryx 0.7.23 `NavMenu/NavHeadingMenuItem.tsx`.
const itemStyles = stylex.create({
  root: {
    boxSizing: "border-box",
    userSelect: "none",
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    borderRadius: radiusVars["--radius-element"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: {
      default: "transparent",
      ":focus": colorVars["--color-overlay-hover"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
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
    textDecoration: "none",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
  disabled: {
    opacity: 0.5,
    cursor: "default",
  },
});

const itemSizeStyles = stylex.create({
  sm: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
  },
  lg: {
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-3"],
  },
});

// Copied from Astryx 0.7.23 `Popover/usePopover.tsx`, the popover's surface,
// and `SideNav/SideNavHeading.tsx`, its content's padding and the heading it
// repeats above the rows.
const panelStyles = stylex.create({
  surface: {
    position: "relative",
    backgroundColor: colorVars["--color-background-popover"],
    color: colorVars["--color-text-primary"],
    "--_popover-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_popover-radius)",
    boxShadow: shadowVars["--shadow-low"],
  },
  content: {
    padding: spacingVars["--spacing-1"],
    overflow: "hidden",
  },
  heading: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    color: "inherit",
    textAlign: "start",
    minHeight: spacingVars["--spacing-8"],
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
    },
    paddingInlineEnd: spacingVars["--spacing-2"],
    paddingBlock: 0,
    marginBlockStart: spacingVars["--spacing-1"],
    marginBlockEnd: spacingVars["--spacing-2"],
    marginInline: spacingVars["--spacing-1"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  // The margin the heading's `panelStyle` gives as `--_panel-overlap`, on the
  // side facing the heading: a flip swaps Astryx's margins, so the panel
  // flipped above still covers the heading.
  below: { marginBlockStart: "var(--_panel-overlap, 0px)" },
  above: { marginBlockEnd: "var(--_panel-overlap, 0px)" },
  // The kit focuses its popup, which Astryx's menu never takes: the rows
  // show the focus.
  popup: { outline: "none" },
  wrapperContents: { display: "contents" },
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. The panel's own margins place it over the heading.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

/** One row: a link, with an optional icon and a line below its label. */
export interface NavHeadingMenuItemProps {
  readonly label: string;
  /** A line below the label. */
  readonly description?: string | undefined;
  /** A glyph, or a registered name, before the label. */
  readonly icon?: Glyph | IconName | NamespacedIconName | undefined;
  readonly href: string;
  /** Keeps the row focusable but drops its link. */
  readonly isDisabled?: boolean | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** A rule between groups of rows, Astryx's `<Divider />` in the menu. */
export interface NavHeadingMenuDividerData {
  readonly type: "divider";
}

export type NavHeadingMenuOption =
  | NavHeadingMenuItemProps
  | NavHeadingMenuDividerData;

/** The `menu` a `SideNavHeading` or `TopNavHeading` opens. */
export interface NavHeadingMenuProps {
  /** The rows in order, with dividers. */
  readonly items: readonly NavHeadingMenuOption[];
  /** The rows' padding and the menu's least width; `md` by default. */
  readonly size?: NavHeadingMenuSize | undefined;
  /** The menu's least width, over `size`'s. Numbers are pixels. */
  readonly minWidth?: number | string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const NavHeadingMenuOmittedProps = {
  children: {
    rule: "out-of-scope",
    reason:
      "The compound rows; `items` lists them as data, which the kit draws.",
  },
  ref: {
    rule: "react-runtime",
    reason: "A React ref; the kit's popup is the menu element.",
  },
} satisfies OmittedProps;

export const NavHeadingMenuItemOmittedProps = {
  onClick: {
    rule: "out-of-scope",
    reason:
      "An action row; every heading menu in the app lists links, so every row has an `href`.",
  },
  ref: {
    rule: "react-runtime",
    reason: "A React ref; the kit's `linkItem` is the row element.",
  },
} satisfies OmittedProps;

const isDivider = (
  option: NavHeadingMenuOption,
): option is NavHeadingMenuDividerData => "type" in option;

const cssSize = (value: number | string) =>
  typeof value === "number" ? `${String(value)}px` : value;

const { open: _open, ...menuPropsFields } = KitMenu.MenuProps.fields;

const HeadingMenuMessage = UiSchema.TaggedEnum({
  RequestedOpenHeadingMenu: {},
  RequestedCloseHeadingMenu: { byLeaving: Schema.Boolean },
  CompletedWaitBeforeHoverRearm: {},
});

/**
 * Copied from Astryx 0.7.23 `hooks/useMenuHover.ts`: `REOPEN_SUPPRESS_MS`. The
 * panel covers the heading, so the pointer is over the heading again once it
 * closes, and a hover would reopen it at once.
 */
const HOVER_REARM_DELAY = Duration.millis(300);

const WaitBeforeHoverRearm = Command.make(
  "NavHeadingMenu.WaitBeforeHoverRearm",
  { args: {}, mode: "switch" },
  () =>
    Effect.as(
      Effect.sleep(HOVER_REARM_DELAY),
      HeadingMenuMessage.CompletedWaitBeforeHoverRearm(),
    ),
);

/**
 * The kit's `Menu` with `open` in its Model, which grants each request. A
 * close the pointer did not make by leaving turns hover opening off for
 * 300ms, as Astryx's does. Its parts are the kit's, and `closes`, a button
 * that closes the menu.
 */
const HeldMenu = Html.component({
  name: "AstryxNavHeadingMenu",
  props: Schema.Struct(menuPropsFields),
  model: Schema.Struct({ open: Schema.Boolean, hoverArmed: Schema.Boolean }),
  message: HeadingMenuMessage,
  restore: false,
}).make({
  init: () => ({ open: false, hoverArmed: true }),
  update: {
    RequestedOpenHeadingMenu: ($) => $.evolve({ open: true }),
    RequestedCloseHeadingMenu: ($, { byLeaving }) =>
      byLeaving
        ? $.evolve({ open: false })
        : $.evolve({ open: false, hoverArmed: false }).run(
            WaitBeforeHoverRearm.make({}),
          ),
    CompletedWaitBeforeHoverRearm: ($) => $.evolve({ hoverArmed: true }),
  },
  parts: (p, model) =>
    p.child(KitMenu.Menu, {
      props: {
        ...p.props,
        open: model.open,
        openOnHover: p.props.openOnHover === true && model.hoverArmed,
      },
      onEmit: {
        RequestedOpen: () => HeadingMenuMessage.RequestedOpenHeadingMenu(),
        RequestedClose: ({ reason }) =>
          HeadingMenuMessage.RequestedCloseHeadingMenu({
            byLeaving: reason === "trigger-hover",
          }),
        Picked: () => undefined,
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      parts: (menu) => ({
        ...menu,
        closes: p.part("button", (button) =>
          button.on("click", () =>
            HeadingMenuMessage.RequestedCloseHeadingMenu({ byLeaving: false }),
          ),
        ),
      }),
    }),
});

type HeldParts = Parameters<
  NonNullable<Parameters<typeof HeldMenu>[1]["view"]>
>[0];

/** What a heading's menu needs from the heading that opens it. */
export interface HeadingMenuOptions<M, R> {
  /** The menu instance's key, for sibling headings that each have one. */
  readonly key?: string | undefined;
  readonly menu: NavHeadingMenuProps;
  /** Hover opens it after this many milliseconds. */
  readonly hoverDelay: number;
  /** Picking a row closes the menu. */
  readonly closeOnPick: boolean;
  /**
   * Places the panel against the heading, the trigger. Its margin on the side
   * facing the heading goes in `--_panel-overlap`, so a flip keeps it there.
   */
  readonly panelStyle: stylex.StyleXStyles;
  /** Draws the heading, the menu's trigger, with the kit's `trigger` part. */
  readonly trigger: (trigger: HeldParts["trigger"]) => View.Content<M, R>;
  /** The heading the panel repeats above the rows, inside a button. */
  readonly heading: readonly (View.Content<M, R> | null)[];
}

/**
 * A heading's menu: the heading, as the kit's trigger, then the panel that
 * covers it, in a `display: contents` wrapper, whose builder it returns.
 */
export const headingMenu = <M, R>(
  h: Html.H<M>,
  options: HeadingMenuOptions<M, R>,
) => {
  const { menu } = options;
  const size = menu.size ?? "md";
  const values = menu.items.map((_, index) => `row-${String(index)}`);
  const held = HeldMenu(h, {
    key: options.key,
    props: {
      side: "bottom",
      align: "start",
      collisionPadding: LAYER_GUTTER,
      modal: false,
      openOnHover: true,
      delay: options.hoverDelay,
      closeDelay: 200,
      items: menu.items.flatMap((option, index) =>
        isDivider(option)
          ? []
          : [
              {
                value: values[index] ?? "",
                label: option.label,
                disabled: option.isDisabled === true,
              },
            ],
      ),
    },
    view: (held) =>
      withStyleX(elementOf(h, "div"), panelStyles.wrapperContents).children(
        options.trigger(held.trigger),
        held
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              positionerStyles.base,
            ]),
          )
          .children(
            withStyleX(withThemeProps(elementOf(h, "div"), "popover", {}), [
              surfaceEdgeStyles.edgeWithFocusRing,
              panelStyles.surface,
              held.side === "top"
                ? [layerAnimations.above, panelStyles.above]
                : [layerAnimations.below, panelStyles.below],
              options.panelStyle,
            ]).children(
              withStyleX(elementOf(h, "div"), panelStyles.content).children(
                withStyleX(held.closes(elementOf(h, "button")), [
                  focusOutlineStyles.focusVisible,
                  panelStyles.heading,
                ])
                  .attr("type", "button")
                  .children(...options.heading),
                withStyleX(
                  held.popup(elementOf(h, "div")),
                  panelStyles.popup,
                ).children(
                  withStyleX(
                    withThemeProps(elementOf(h, "div"), "nav-heading-menu", {
                      size,
                    }),
                    [
                      menuStyles.root,
                      menuSizeStyles[size],
                      menu.minWidth === undefined
                        ? null
                        : menuStyles.minWidth(cssSize(menu.minWidth)),
                      menu.xstyle,
                    ],
                  )
                    .attr("role", "none")
                    .children(
                      menu.items.map((option, index) =>
                        isDivider(option)
                          ? held
                              .separator(Divider(h))
                              .key(`divider:${String(index)}`)
                          : row(
                              h,
                              held,
                              option,
                              values[index] ?? "",
                              size,
                              options.closeOnPick,
                            ),
                      ),
                    ),
                ),
              ),
            ),
          ),
      ),
  });
  return withStyleX(elementOf(h, "div"), panelStyles.wrapperContents).children(
    held,
  );
};

const row = <M>(
  h: Html.H<M>,
  held: HeldParts,
  item: NavHeadingMenuItemProps,
  value: string,
  size: NavHeadingMenuSize,
  closeOnPick: boolean,
) => {
  const isDisabled = item.isDisabled === true;
  return withStyleX(
    withThemeProps(
      held.linkItem({
        element: elementOf(h, "a"),
        value,
        closeOnClick: closeOnPick,
      }),
      "nav-heading-menu-item",
      { size },
    ),
    [
      focusOutlineStyles.focusVisible,
      itemStyles.root,
      itemSizeStyles[size],
      isDisabled && itemStyles.disabled,
      item.xstyle,
    ],
  )
    .attr("href", isDisabled ? undefined : item.href)
    .attr("draggable", "false")
    .children(
      item.icon === undefined
        ? null
        : Icon(h, { icon: item.icon, size: "sm", color: "secondary" }),
      withStyleX(elementOf(h, "span"), itemStyles.content).children(
        Text(h, { type: "body", maxLines: 1 }).children(item.label),
        item.description === undefined || item.description === ""
          ? null
          : Text(h, { type: "supporting", maxLines: 1 }).children(
              item.description,
            ),
      ),
    );
};
