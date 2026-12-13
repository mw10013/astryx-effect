// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TabMenu`, its look ported from Astryx 0.7.23
 * `TabList/TabMenu.tsx` and `Popover/usePopover.tsx`, and drawn on the
 * kit's `Menu`: a tab-shaped trigger, labelled with the selected option or
 * `label`, that opens a menu of more tabs under a `label` heading.
 *
 * The behavior is the kit's, as `effect/ui/kit/Menu` documents it: the
 * keyboard, the typeahead, the pointer, the placement and the ARIA, each
 * option a radio item checked while it is the selected tab. No caller in
 * this app decides when the menu opens, so it holds `open` in its own Model
 * and grants every request, as `Selector` does. Picking an option closes the
 * menu and emits `Selected` with its value, as `TabList`'s `Selected` does,
 * so one message serves both.
 *
 * Astryx reads the selected value and the size from its `TabList` parent.
 * Here they are props: the menu sits after a `TabList` in the same row, and
 * the caller passes it the strip's `value` and `size`.
 *
 * Left out: the trigger's place among the strip's arrow-key stops, which the
 * kit's `Tabs` keeps to its own tabs, so the trigger is a tab stop of its
 * own; the press model where a held pointer slides across the options; the
 * indicator's drop onto a `hasDivider` strip's rail, whose offset the strip
 * sets for its own children, so beside such a strip the trigger's indicator
 * sits on its own bottom edge.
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
  sizeVars,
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
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { tabEdgeStop, tabFocusRing } from "./tabEdge.ts";
import type { TabListSize } from "./TabList.ts";
import { tabScope } from "./tabMarkers.stylex";

/** One option of the menu, a tab the strip has no room for. */
export interface TabMenuOption<V extends string = string> {
  readonly value: V;
  readonly label: string;
  /** A glyph drawn before the label. */
  readonly icon?: Glyph | undefined;
}

/** The props that draw the menu, with Astryx's names. */
export interface TabMenuLookProps<V extends string = string> {
  /** The trigger's text while no option is selected, and the menu's heading. */
  readonly label: string;
  readonly options: readonly TabMenuOption<V>[];
  /** StyleX styles merged after the trigger's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** What Astryx reads from its `TabList` parent. */
export interface TabMenuStripProps<V extends string = string> {
  /** The strip's selected value; the trigger shows the option that has it. */
  readonly value: V;
  /** The strip's `size`, `md` by default. */
  readonly size?: TabListSize | undefined;
}

export interface TabMenuProps<M, V extends string = string>
  extends TabMenuLookProps<V>, TabMenuStripProps<V> {
  /** Names the instance under its parent; two menus there each need one. */
  readonly key?: string | undefined;
  readonly onEmit: {
    readonly Selected: (event: { readonly value: V }) => M | undefined;
  };
}

export const TabMenuOmittedProps = {} satisfies OmittedProps;

// Copied from Astryx 0.7.23 `TabList/TabMenu.tsx`.
const styles = stylex.create({
  trigger: {
    position: "relative",
    isolation: "isolate",
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    "--_tab-inset-inline-start": spacingVars["--spacing-3"],
    "--_tab-inset-inline-end": spacingVars["--spacing-3"],
    paddingInline:
      "var(--_tab-inset-inline-start) var(--_tab-inset-inline-end)",
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-element"],
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textDecoration: "none",
    transitionProperty: "color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  triggerSelected: {
    color: colorVars["--color-text-primary"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  triggerLabel: {
    position: "relative",
    display: "inline-grid",
    alignItems: "center",
    alignSelf: "stretch",
  },
  triggerLabelText: { gridRowStart: 1, gridColumnStart: 1 },
  triggerLabelSizer: {
    gridRowStart: 1,
    gridColumnStart: 1,
    visibility: "hidden",
    pointerEvents: "none",
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  indicator: {
    position: "absolute",
    bottom: "var(--_tab-indicator-bottom, -1px)",
    insetInlineStart: "var(--_tab-inset-inline-start)",
    insetInlineEnd: "var(--_tab-inset-inline-end)",
    height: "2px",
    borderRadius: radiusVars["--radius-full"],
    pointerEvents: "none",
    transitionProperty: "opacity, background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  indicatorSelected: {
    backgroundColor: colorVars["--color-icon-primary"],
    opacity: 1,
  },
  hoverBg: {
    position: "absolute",
    zIndex: -1,
    inset: 0,
    margin: "auto",
    width: "100%",
    borderRadius: radiusVars["--radius-element"],
    pointerEvents: "none",
    backgroundColor: {
      default: "transparent",
      [stylex.when.ancestor(":hover", tabScope)]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevron: {
    width: spacingVars["--spacing-4"],
    height: spacingVars["--spacing-4"],
    flexShrink: 0,
  },
  chevronIcon: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronOpen: { transform: "rotate(180deg)" },
  dropdown: {
    userSelect: "none",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-1"],
  },
  menuItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-element"],
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-primary"],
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
  },
  menuItemSelected: { fontWeight: fontWeightVars["--font-weight-medium"] },
  menuItemContent: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  menuHeading: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-secondary"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
  },
  wrapperContents: { display: "contents" },
});

const sizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.23 `Popover/usePopover.tsx`: the popover's surface.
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
// fill and padding. Astryx's TabMenu opens its popover with no offset.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

const ENTRANCE = {
  top: layerAnimations.above,
  bottom: layerAnimations.below,
  left: layerAnimations.start,
  right: layerAnimations.end,
  "inline-start": layerAnimations.start,
  "inline-end": layerAnimations.end,
} as const;

const { open: _open, ...menuPropsFields } = KitMenu.MenuProps.fields;

const TabMenuEvents = UiSchema.TaggedEnum({
  Selected: { value: Schema.String },
});

const TabMenuMessage = UiSchema.TaggedEnum({
  RequestedOpenTabMenu: {},
  RequestedCloseTabMenu: {},
  PickedTabMenu: { value: Schema.String },
});

/**
 * The kit's `Menu` with `open` in its Model, which grants each request and
 * emits `Selected` for each pick. Its parts are the kit's.
 */
const HeldMenu = Html.component({
  name: "AstryxTabMenu",
  props: Schema.Struct(menuPropsFields),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: TabMenuMessage,
  events: TabMenuEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenTabMenu: ($) => $.evolve({ open: true }),
    RequestedCloseTabMenu: ($) => $.evolve({ open: false }),
    PickedTabMenu: ($, { value }) => $.emit(TabMenuEvents.Selected({ value })),
  },
  parts: (p, model) =>
    p.child(KitMenu.Menu, {
      props: { ...p.props, open: model.open },
      onEmit: {
        RequestedOpen: () => TabMenuMessage.RequestedOpenTabMenu(),
        RequestedClose: () => TabMenuMessage.RequestedCloseTabMenu(),
        Picked: ({ value }) => TabMenuMessage.PickedTabMenu({ value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      parts: (menu) => menu,
    }),
});

/**
 * A tab-shaped trigger and its menu of more tabs, drawn after a `TabList` in
 * the same row. The trigger shows the selected option's label and the tab
 * indicator while the strip's `value` is one of `options`, and `label`
 * otherwise.
 */
export const TabMenu = <M, V extends string>(
  h: Html.H<M>,
  props: TabMenuProps<M, V>,
) => {
  const size = props.size ?? "md";
  const selected = props.options.find(({ value }) => value === props.value);
  const triggerLabel = selected?.label ?? props.label;
  const isSelected = selected !== undefined;
  return HeldMenu(h, {
    key: props.key,
    props: {
      side: "bottom",
      align: "start",
      collisionPadding: LAYER_GUTTER,
      items: props.options.map(({ value, label }) => ({
        value,
        label,
        checked: value === props.value,
      })),
    },
    onEmit: {
      Selected: ({ value }) => {
        const option = props.options.find((o) => o.value === value);
        return option === undefined
          ? undefined
          : props.onEmit.Selected({ value: option.value });
      },
    },
    view: (menu) =>
      withStyleX(elementOf(h, "div"), styles.wrapperContents).children(
        withStyleX(
          withThemeProps(
            menu.trigger({ element: elementOf(h, "button") }),
            "tab-menu",
            {},
          ),
          [
            focusOutlineStyles.focusVisible,
            styles.trigger,
            tabEdgeStop.stop,
            sizeStyles[size],
            isSelected && styles.triggerSelected,
            tabScope,
            tabFocusRing.inside,
            props.xstyle,
          ],
        )
          .attr("data-tab-menu", "")
          .children(
            withStyleX(elementOf(h, "span"), [
              styles.hoverBg,
              sizeStyles[size],
            ]).attr("aria-hidden", "true"),
            withStyleX(elementOf(h, "span"), styles.triggerLabel).children(
              withStyleX(
                elementOf(h, "span"),
                styles.triggerLabelText,
              ).children(triggerLabel),
              withStyleX(elementOf(h, "span"), styles.triggerLabelSizer)
                .attr("aria-hidden", "true")
                .children(triggerLabel),
            ),
            withStyleX(elementOf(h, "span"), styles.chevron)
              .attr("aria-hidden", "true")
              .children(
                Icon(h, {
                  icon: "chevronDown",
                  xstyle: [styles.chevronIcon, menu.open && styles.chevronOpen],
                  size: "sm",
                }),
              ),
            isSelected
              ? withStyleX(
                  withThemeProps(elementOf(h, "span"), "tab-indicator", {
                    selected: "selected",
                  }),
                  [styles.indicator, styles.indicatorSelected],
                )
              : null,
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
              ENTRANCE[menu.side],
            ]).children(
              withStyleX(
                withThemeProps(
                  menu.popup(elementOf(h, "div")),
                  "tab-menu-dropdown",
                  {},
                ),
                styles.dropdown,
              )
                .attr("aria-label", props.label)
                .children(
                  withStyleX(elementOf(h, "span"), styles.menuHeading)
                    .attr("role", "presentation")
                    .children(props.label),
                  menu
                    .radioGroup(
                      withStyleX(elementOf(h, "div"), styles.wrapperContents),
                    )
                    .children(
                      props.options.map((option) => {
                        const isChecked = option.value === props.value;
                        return withStyleX(
                          withThemeProps(
                            menu.radioItem({
                              element: elementOf(h, "div"),
                              value: option.value,
                              closeOnClick: true,
                            }),
                            "tab-menu-item",
                            {},
                          ),
                          [
                            focusOutlineStyles.focusVisible,
                            styles.menuItem,
                            isChecked && styles.menuItemSelected,
                          ],
                        ).children(
                          withStyleX(
                            elementOf(h, "span"),
                            styles.menuItemContent,
                          ).children(
                            option.icon === undefined
                              ? null
                              : Icon(h, {
                                  icon: option.icon,
                                  size: "sm",
                                  color: "secondary",
                                }),
                            option.label,
                          ),
                          isChecked
                            ? Icon(h, {
                                icon: "check",
                                color: "accent",
                                size: "sm",
                              })
                            : null,
                        );
                      }),
                    ),
                ),
            ),
          ),
      ),
  });
};
