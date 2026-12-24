// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TabList` and `Tab`, their look ported from Astryx 0.7.35
 * `TabList/TabList.tsx` and `TabList/Tab.tsx`, and drawn on the kit's
 * `Tabs`. The styles are copied from those files, which keep them private;
 * the focus ring and the press overlay are Astryx's exported ones.
 *
 * The behavior is the kit's, as `effect/ui/kit/Tabs` documents it: the
 * roving tab stop, the arrow, Home and End keys, the ARIA and the `Selected`
 * event. Its props, `tabs` aside, are the kit's `TabsProps`, and each tab's
 * `value` and `disabled` are the kit's `TabsTab`. The kit's tabs are a
 * `tablist`, so this is Astryx's `role="tablist"` pattern: the strip is the
 * kit's `list`, inside Astryx's `div`, and each tab a `<button>`. The tabs
 * are the third argument, where Astryx takes `Tab` children.
 *
 * Left out: the edge fades and the scroll buttons of a strip wider than its
 * tabs, and its scrolling the focused tab into view, which Astryx measures
 * in React; a strip that overflows still scrolls. The navigation pattern,
 * a `<nav>` of `aria-current` tabs and link tabs; `TabMenu`; the arrow-key
 * hint; the touch press.
 */

import { EDGE_COMP_ATTR } from "@astryxdesign/core/Layout/edgeCompensation.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";
import * as Tabs from "effect/ui/kit/Tabs";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { tabEdgeStop, tabFocusRing, tabListEdge } from "./tabEdge.ts";
import { tabScope } from "./tabMarkers.stylex";

export type TabListSize = "sm" | "md" | "lg";
export type TabListLayout = "hug" | "fill";
export type TabListOverflow = "auto" | "scroll" | "visible";
export type TabListEdge =
  | "padded"
  | "outset"
  | "outsetStart"
  | "outsetEnd"
  | "bleed";

/** The props that draw the strip, with Astryx's names and values. */
export interface TabListLookProps {
  /** The tablist's name; Astryx's "Tabs" by default. */
  readonly "aria-label"?: string | undefined;
  /** `md` by default, for every tab. */
  readonly size?: TabListSize | undefined;
  /** `hug` sizes each tab to its label; `fill` shares the strip's width. */
  readonly layout?: TabListLayout | undefined;
  /** A border under the strip, which the selected tab's indicator sits on. */
  readonly hasDivider?: boolean | undefined;
  /**
   * Where the first and last tab sit against the content line of the
   * container's padding: `padded` keeps each tab's own padding; `outset`,
   * `outsetStart` and `outsetEnd` move the edge labels onto the line, at both
   * edges or one; `bleed` also stretches the strip to the padding's edges.
   * `padded` by default; `layout="fill"` keeps an outset value `padded`.
   */
  readonly edge?: TabListEdge | undefined;
  /** `visible` lets the tabs overflow the strip; otherwise it scrolls. */
  readonly overflow?: TabListOverflow | undefined;
  /** StyleX styles merged after the strip's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Tabs` options: `props` without `tabs`, `onEmit` and `key`. */
export interface TabListBehaviorProps<M, V extends string> extends Pick<
  View.Child.Options<never, Tabs.TabsEvents<V>, M>,
  "key" | "onEmit"
> {
  readonly props: Omit<Tabs.TabsProps<V>, "tabs">;
}

export type TabListProps<M, V extends string = string> = TabListLookProps &
  TabListBehaviorProps<M, V>;

export const TabListOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Selected` event." },
  role: {
    rule: "kit-owns-it",
    reason:
      "The kit's `list` is always a `tablist`; Astryx's navigation pattern is left out.",
  },
  children: {
    rule: "react-runtime",
    reason: "`Tab` elements; the tabs are the third argument.",
  },
  isFullBleed: {
    rule: "out-of-scope",
    reason: 'Deprecated for `edge="bleed"`.',
  },
} satisfies OmittedProps;

/** The props that draw a tab, with Astryx's names. */
export interface TabLookProps<M> {
  /** The tab's text, or its `aria-label` when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Content<M> | undefined;
  /** Drawn in place of `icon` while the tab is selected. */
  readonly selectedIcon?: View.Content<M> | undefined;
  /** Drawn after the label, such as a count. */
  readonly endContent?: View.Content<M> | undefined;
  /** StyleX styles merged after the tab's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** One tab: the kit's `TabsTab` and its look. */
export type TabProps<M, V extends string = string> = Tabs.TabsTab<V> &
  TabLookProps<M>;

export const TabOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `TabsTab` value." },
  panelId: {
    rule: "kit-owns-it",
    reason:
      "The kit's `root` points each tab at the `panel` drawn for its value.",
  },
  href: {
    rule: "out-of-scope",
    reason: "A link tab, which only Astryx's navigation pattern draws.",
  },
  as: {
    rule: "react-runtime",
    reason: "A custom link component for a link tab.",
  },
} satisfies OmittedProps;

const RING_BLEED = `calc(${focusVars["--focus-outline-width"]} + ${focusVars["--focus-outline-offset"]})`;
const BLEED_VAR = "--_tab-strip-bleed";
const BLEED = `var(${BLEED_VAR})`;
const INDICATOR_BLEED = "calc(-1 * var(--_tab-indicator-bottom, -1px))";
const BLOCK_END_BLEED = `max(${BLEED}, ${INDICATOR_BLEED})`;
const SCROLL_EDGE_INSET = `calc(${BLEED} + ${spacingVars["--spacing-8"]})`;

// Copied from Astryx 0.7.35 `TabList/TabList.tsx`.
const listStyles = stylex.create({
  nav: {
    display: "flex",
    alignItems: "stretch",
    gap: spacingVars["--spacing-0-5"],
    maxWidth: "100%",
    minWidth: 0,
    position: "relative",
  },
  fill: { width: "100%" },
  divider: {
    borderBottomWidth: borderVars["--border-width"],
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    "--_tab-indicator-bottom": `calc(-1 * (${spacingVars["--spacing-1"]} + ${borderVars["--border-width"]}))`,
  },
  strip: {
    display: "flex",
    alignItems: "stretch",
    gap: "inherit",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignSelf: "flex-start",
  },
  stripScroll: {
    overflowX: "auto",
    overflowY: "hidden",
    overscrollBehaviorX: "contain",
    scrollPaddingInline: SCROLL_EDGE_INSET,
    scrollbarWidth: "none",
    scrollBehavior: {
      default: "smooth",
      "@media (prefers-reduced-motion: reduce)": "auto",
    },
    [BLEED_VAR]: {
      default: "0px",
      ":has(:focus-visible:not([data-tab-value], [data-tab-menu]))": RING_BLEED,
    },
    paddingBlockStart: BLEED,
    marginBlockStart: `calc(-1 * (${BLEED}))`,
    paddingBlockEnd: BLOCK_END_BLEED,
    marginBlockEnd: `calc(-1 * (${BLOCK_END_BLEED}))`,
    maskImage: "none",
  },
});

const INDICATOR_FADE_REDUCED = `min(${durationVars["--duration-fast"]}, 200ms)`;

// Copied from Astryx 0.7.35 `TabList/Tab.tsx`.
const tabStyles = stylex.create({
  base: {
    position: "relative",
    isolation: "isolate",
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
    whiteSpace: "nowrap",
    transitionProperty: "color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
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
      [stylex.when.ancestor(":active", tabScope)]: {
        default: colorVars["--color-overlay-pressed"],
        "@media (hover: hover)": colorVars["--color-overlay-pressed"],
        "@media (pointer: coarse)": "transparent",
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  selected: {
    color: colorVars["--color-text-primary"],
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
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": INDICATOR_FADE_REDUCED,
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  indicatorSelected: {
    backgroundColor: colorVars["--color-accent"],
    opacity: 1,
  },
  indicatorUnselected: { backgroundColor: "transparent", opacity: 0 },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  labelContainer: { display: "inline-grid", textAlign: "center" },
  labelText: { gridRowStart: 1, gridColumnStart: 1, alignSelf: "center" },
  labelSizer: {
    gridRowStart: 1,
    gridColumnStart: 1,
    alignSelf: "center",
    visibility: "hidden",
    pointerEvents: "none",
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  endContentWrapper: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
  },
  hug: { flexShrink: 0 },
  fill: { flex: 1, justifyContent: "center" },
});

const sizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

const iconSizeStyles = stylex.create({
  sm: { width: "14px", height: "14px" },
  md: { width: "16px", height: "16px" },
  lg: { width: "18px", height: "18px" },
});

const isDrawn = (content: unknown) =>
  content !== undefined && content !== null && content !== false;

/**
 * Creates a tab strip over the values `options.value` decodes, as the kit's
 * `makeTabs`. Create it once at module level.
 *
 * Tab reaches the selected tab, the arrow keys move focus between the tabs,
 * and a click or Space or Enter selects one, which emits the kit's
 * `Selected`.
 *
 * The result carries the kit component it draws as `Tabs`. A `Scene`
 * of the caller, where that component is a leaf, sends its events with
 * `childEmit(<made>.Tabs, key, event)`.
 */
export const makeTabList = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const KitTabs = Tabs.makeTabs(options);
  const view = <M>(
    h: Html.H<M>,
    props: TabListProps<M, V>,
    tabs: readonly TabProps<M, V>[],
  ) => {
    const size = props.size ?? "md";
    const isFill = props.layout === "fill";
    const hasScroll = props.overflow !== "visible";
    const edge = props.edge ?? "padded";
    const isOutset = !isFill && edge.startsWith("outset");
    const outsetStart = isOutset && edge !== "outsetEnd";
    const outsetEnd = isOutset && edge !== "outsetStart";
    return KitTabs(h, {
      key: props.key,
      props: {
        ...props.props,
        tabs: tabs.map(({ value, disabled }) => ({ value, disabled })),
      },
      onEmit: props.onEmit,
      view: (kit) =>
        withStyleX(withThemeProps(elementOf(h, "div"), "tab-list", { size }), [
          listStyles.nav,
          tabListEdge.root,
          isFill && listStyles.fill,
          props.hasDivider === true && listStyles.divider,
          edge === "bleed" && tabListEdge.bleed,
          outsetStart && tabListEdge.outsetStart,
          outsetEnd && tabListEdge.outsetEnd,
          props.xstyle,
        ])
          .attr(EDGE_COMP_ATTR, "")
          .children(
            kit
              .list(
                withStyleX(
                  withThemeProps(elementOf(h, "div"), "tab-strip", {}),
                  [
                    listStyles.strip,
                    tabListEdge.strip,
                    hasScroll && listStyles.stripScroll,
                  ],
                ),
              )
              .attr("aria-label", props["aria-label"] ?? "Tabs")
              .children(
                tabs.map((tab) => {
                  const isSelected = tab.value === props.props.value;
                  const isDisabled = tab.disabled === true;
                  const isLabelHidden = tab.isLabelHidden === true;
                  const icon =
                    isSelected && isDrawn(tab.selectedIcon)
                      ? tab.selectedIcon
                      : tab.icon;
                  const button = withStyleX(elementOf(h, "button"), [
                    focusOutlineStyles.focusVisible,
                    tabStyles.base,
                    tabEdgeStop.stop,
                    sizeStyles[size],
                    isSelected && tabStyles.selected,
                    isFill ? tabStyles.fill : tabStyles.hug,
                    !isDisabled && tabScope,
                    !isDisabled && interactionOverlayStyles.pressedAlpha,
                    tabFocusRing.inside,
                    tab.xstyle,
                  ])
                    .attr("aria-label", isLabelHidden ? tab.label : undefined)
                    .attr("data-tab-value", tab.value)
                    .attr(EDGE_COMP_ATTR, "");
                  return withThemeProps(
                    kit.tab({ element: button, value: tab.value }),
                    "tab",
                    {
                      selected: isSelected ? "selected" : undefined,
                      disabled: isDisabled ? "disabled" : undefined,
                    },
                  ).children(
                    withStyleX(elementOf(h, "span"), [
                      tabStyles.hoverBg,
                      sizeStyles[size],
                    ]).attr("aria-hidden", "true"),
                    isDrawn(icon)
                      ? withStyleX(elementOf(h, "span"), [
                          tabStyles.icon,
                          iconSizeStyles[size],
                        ]).children(icon)
                      : null,
                    !isLabelHidden && tab.label !== ""
                      ? withStyleX(
                          elementOf(h, "span"),
                          tabStyles.labelContainer,
                        ).children(
                          withStyleX(
                            elementOf(h, "span"),
                            tabStyles.labelText,
                          ).children(tab.label),
                          withStyleX(elementOf(h, "span"), tabStyles.labelSizer)
                            .attr("aria-hidden", "true")
                            .children(tab.label),
                        )
                      : null,
                    isDrawn(tab.endContent)
                      ? withStyleX(
                          elementOf(h, "span"),
                          tabStyles.endContentWrapper,
                        ).children(tab.endContent)
                      : null,
                    withStyleX(
                      withThemeProps(elementOf(h, "span"), "tab-indicator", {
                        selected: isSelected ? "selected" : undefined,
                      }),
                      [
                        tabStyles.indicator,
                        isSelected
                          ? tabStyles.indicatorSelected
                          : tabStyles.indicatorUnselected,
                      ],
                    ),
                  );
                }),
              ),
          ),
    });
  };
  return Object.assign(view, { Tabs: KitTabs });
};

/** A tab strip over string values, as the kit's `Tabs`. */
export const TabList = makeTabList({ value: Schema.String });
