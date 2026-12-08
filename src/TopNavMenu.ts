// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavMenu`, its look ported from Astryx 0.7.19
 * `TopNav/TopNavMenu.tsx` and `Popover/usePopover.tsx`, and drawn on the
 * kit's `Menu`: a nav item whose hover or press opens a menu of rich rows,
 * each an icon tile, a title and a line below it.
 *
 * The behavior is the kit's, as `effect/ui/kit/Menu` documents it: the hover
 * open after `delay` and the close `hideDelay` after the pointer leaves, the
 * keyboard, the typeahead, the placement and the ARIA, Astryx's own menu
 * pattern. No caller decides when the menu opens, so it holds `open` in its
 * own Model and grants every request, as `TabMenu` does. A row with `href` is
 * the kit's `linkItem`; a row without one is an `item`, and picking it emits
 * `Picked` with its title, which stands for Astryx's `onClick`.
 *
 * Left out: an item's `onClick`, which the `Picked` event replaces; the
 * drawer and phone bar an `AppShell` draws a `TopNav` in; the press model
 * where a held pointer slides across the rows; a mouse pick closes the menu,
 * where Astryx's leaves it open.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitMenu from "effect/ui/kit/Menu";
import * as UiSchema from "effect/ui/UiSchema";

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
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

// Copied from Astryx 0.7.19 `TopNav/TopNavMenu.tsx`.
const styles = stylex.create({
  trigger: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1-5"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-secondary"],
    textDecoration: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color, color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundColor: {
      default: "transparent",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    borderWidth: 0,
    borderStyle: "none",
    fontFamily: "inherit",
  },
  triggerOpen: {
    color: colorVars["--color-text-primary"],
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    width: "1em",
    height: "1em",
    fontSize: "inherit",
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },
  menuContainer: {
    userSelect: "none",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    minWidth: 280,
    padding: spacingVars["--spacing-1"],
  },
  menuItem: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    textDecoration: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundColor: {
      default: "transparent",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    borderWidth: 0,
    borderStyle: "none",
  },
  menuItemIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-neutral"],
    flexShrink: 0,
  },
  menuItemContent: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  menuItemTitle: {
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-primary"],
  },
  menuItemDescription: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
  wrapperContents: { display: "contents" },
  // The kit focuses its popup, which Astryx's menu never takes: the rows
  // show the focus.
  popup: { outline: "none" },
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
// fill and padding.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

/** One row of the menu. */
export interface TopNavMenuItemData {
  readonly title: string;
  /** A line below the title. */
  readonly description?: string | undefined;
  /** A glyph, or a registered name, in the tile before the title. */
  readonly icon?: Glyph | IconName | NamespacedIconName | undefined;
  /**
   * The row's link. A row without one emits `Picked` with its title, which
   * stands for Astryx's item `onClick`.
   */
  readonly href?: string | undefined;
  /** `false` keeps the menu open after the row is picked. */
  readonly hasCloseOnSelect?: boolean | undefined;
}

/** The props that draw the menu, with Astryx's names and values. */
export interface TopNavMenuLookProps {
  /** The trigger's text, and the menu's accessible name. */
  readonly label: string;
  readonly items: readonly TopNavMenuItemData[];
  /** Milliseconds the pointer rests on the trigger before it opens; 150. */
  readonly delay?: number | undefined;
  /** Milliseconds after the pointer leaves before it closes; 200. */
  readonly hideDelay?: number | undefined;
  /** StyleX styles merged after the trigger's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface TopNavMenuProps<M> extends TopNavMenuLookProps {
  readonly key?: string | undefined;
  readonly onEmit?:
    | {
        readonly Picked: (event: { readonly title: string }) => M | undefined;
      }
    | undefined;
}

export const TopNavMenuOmittedProps = {} satisfies OmittedProps;

const { open: _open, ...menuPropsFields } = KitMenu.MenuProps.fields;

const TopNavMenuEvents = UiSchema.TaggedEnum({
  Picked: { title: Schema.String },
});

const TopNavMenuMessage = UiSchema.TaggedEnum({
  RequestedOpenTopNavMenu: {},
  RequestedCloseTopNavMenu: {},
  PickedTopNavMenu: { value: Schema.String },
});

/**
 * The kit's `Menu` with `open` in its Model, which grants each request and
 * emits `Picked` for each pick. Its parts are the kit's.
 */
const HeldMenu = Html.component({
  name: "AstryxTopNavMenu",
  props: Schema.Struct(menuPropsFields),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: TopNavMenuMessage,
  events: TopNavMenuEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenTopNavMenu: ($) => $.evolve({ open: true }),
    RequestedCloseTopNavMenu: ($) => $.evolve({ open: false }),
    PickedTopNavMenu: ($, { value }) =>
      $.emit(TopNavMenuEvents.Picked({ title: value })),
  },
  parts: (p, model) =>
    p.child(KitMenu.Menu, {
      props: { ...p.props, open: model.open },
      onEmit: {
        RequestedOpen: () => TopNavMenuMessage.RequestedOpenTopNavMenu(),
        RequestedClose: () => TopNavMenuMessage.RequestedCloseTopNavMenu(),
        Picked: ({ value }) => TopNavMenuMessage.PickedTopNavMenu({ value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      parts: (menu) => menu,
    }),
});

type HeldParts = Parameters<
  NonNullable<Parameters<typeof HeldMenu>[1]["view"]>
>[0];

/**
 * A nav item that opens a menu of rich rows below it, on hover or a press.
 * Rows are keyed by `title`, as Astryx keys them.
 */
export const TopNavMenu = <M>(h: Html.H<M>, props: TopNavMenuProps<M>) =>
  HeldMenu(h, {
    key: props.key,
    props: {
      side: "bottom",
      align: "start",
      // Astryx's `offset`, `--spacing-1`.
      sideOffset: 4,
      collisionPadding: LAYER_GUTTER,
      modal: false,
      openOnHover: true,
      delay: props.delay ?? 150,
      closeDelay: props.hideDelay ?? 200,
      items: props.items.map((item) => ({
        value: item.title,
        label: item.title,
      })),
    },
    onEmit:
      props.onEmit === undefined
        ? undefined
        : { Picked: ({ title }) => props.onEmit?.Picked({ title }) },
    view: (menu) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        withStyleX(
          withThemeProps(
            menu.trigger({ element: elementOf(h, "button") }),
            "top-nav-menu",
            {},
          ),
          [
            focusOutlineStyles.focusVisible,
            styles.trigger,
            menu.open && styles.triggerOpen,
            props.xstyle,
          ],
        ).children(
          props.label,
          Icon(h, {
            icon: "chevronDown",
            size: "sm",
            color: "inherit",
            xstyle: [styles.chevron, menu.open && styles.chevronOpen],
          }),
        ),
        menu
          .positioner(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              positionerStyles.base,
            ]),
          )
          .children(
            withStyleX(withThemeProps(elementOf(h, "div"), "popover", {}), [
              surfaceEdgeStyles.edgeWithFocusRing,
              surfaceStyles.surface,
              layerAnimations.below,
            ]).children(
              withStyleX(menu.popup(elementOf(h, "div")), [
                styles.popup,
                styles.menuContainer,
              ])
                .attr("aria-label", props.label)
                .children(props.items.map((item) => row(h, menu, item))),
            ),
          ),
      ),
  });

const row = <M>(h: Html.H<M>, menu: HeldParts, item: TopNavMenuItemData) => {
  const closeOnClick = item.hasCloseOnSelect !== false;
  const element =
    item.href === undefined
      ? menu.item({
          element: elementOf(h, "div"),
          value: item.title,
          closeOnClick,
        })
      : menu
          .linkItem({
            element: elementOf(h, "a"),
            value: item.title,
            closeOnClick,
          })
          .attr("href", item.href)
          .attr("draggable", "false");
  return withStyleX(element, [
    focusOutlineStyles.focusVisible,
    styles.menuItem,
  ]).children(
    withStyleX(elementOf(h, "div"), styles.menuItemIcon).children(
      item.icon === undefined ? null : Icon(h, { icon: item.icon }),
    ),
    withStyleX(elementOf(h, "div"), styles.menuItemContent).children(
      withStyleX(elementOf(h, "span"), styles.menuItemTitle).children(
        item.title,
      ),
      item.description === undefined || item.description === ""
        ? null
        : withStyleX(elementOf(h, "span"), styles.menuItemDescription).children(
            item.description,
          ),
    ),
  );
};
