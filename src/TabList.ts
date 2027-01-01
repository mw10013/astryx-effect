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
 * With `role="navigation"`, the kit's NavigationLinks marks the link matching
 * `props.value` with `aria-current="page"`. Disabled links omit `href`.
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
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitNavigationLinks from "effect/ui/kit/NavigationLinks";
import * as Tabs from "effect/ui/kit/Tabs";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { keyboardHint } from "./keyboardHint.ts";
import { PressFeedback } from "./pressFeedback.ts";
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
  readonly role?: "tablist" | "navigation" | undefined;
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
  TabListBehaviorProps<M, V> & { readonly role?: "tablist" | undefined };

export type TabNavigationProps<V extends string = string> = TabListLookProps & {
  readonly key?: string | undefined;
  readonly role: "navigation";
  readonly props: { readonly value: V };
};

export const TabListOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Selected` event." },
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
  /** The destination of an enabled tab in navigation mode. */
  readonly href?: string | undefined;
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
  linkList: {
    display: "flex",
    gap: "inherit",
    listStyleType: "none",
    padding: 0,
    margin: 0,
    flexGrow: 1,
  },
  linkItem: {
    display: "flex",
    "--_tab-inset-inline-start": spacingVars["--spacing-3"],
    "--_tab-inset-inline-end": spacingVars["--spacing-3"],
  },
  rtl: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
  fadeStart: {
    maskImage: {
      default: `linear-gradient(to right, transparent ${BLEED}, black ${SCROLL_EDGE_INSET})`,
      ':is([dir="rtl"] *)': `linear-gradient(to left, transparent ${BLEED}, black ${SCROLL_EDGE_INSET})`,
    },
  },
  fadeEnd: {
    maskImage: {
      default: `linear-gradient(to left, transparent ${BLEED}, black ${SCROLL_EDGE_INSET})`,
      ':is([dir="rtl"] *)': `linear-gradient(to right, transparent ${BLEED}, black ${SCROLL_EDGE_INSET})`,
    },
  },
  fadeBoth: {
    maskImage: `linear-gradient(to right, transparent ${BLEED}, black ${SCROLL_EDGE_INSET}, black calc(100% - ${SCROLL_EDGE_INSET}), transparent calc(100% - ${BLEED}))`,
  },
  arrow: {
    position: "absolute",
    insetBlockStart: 0,
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-background-popover"],
    boxShadow: shadowVars["--shadow-low"],
    color: {
      default: colorVars["--color-text-secondary"],
      ":hover": {
        "@media (hover: hover)": colorVars["--color-text-primary"],
      },
    },
    cursor: "pointer",
  },
  arrowStart: { insetInlineStart: "calc(-1 * var(--_tab-reach-start))" },
  arrowEnd: { insetInlineEnd: "calc(-1 * var(--_tab-reach-end))" },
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
    backgroundImage: {
      default: null,
      [stylex.when.ancestor('[data-astryx-press="on"]', tabScope)]:
        "var(--_press-paint-image)",
      [stylex.when.ancestor('[data-astryx-press="fading"]', tabScope)]:
        "var(--_press-paint-image)",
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

const arrowSizeStyles = stylex.create({
  sm: {
    width: sizeVars["--size-element-sm"],
    height: sizeVars["--size-element-sm"],
  },
  md: {
    width: sizeVars["--size-element-md"],
    height: sizeVars["--size-element-md"],
  },
  lg: {
    width: sizeVars["--size-element-lg"],
    height: sizeVars["--size-element-lg"],
  },
});

const iconSizeStyles = stylex.create({
  sm: { width: "14px", height: "14px" },
  md: { width: "16px", height: "16px" },
  lg: { width: "18px", height: "18px" },
});

const Edge = Schema.Literals(["start", "end"]);
type Edge = typeof Edge.Type;
const Overflow = Schema.Struct({ start: Schema.Boolean, end: Schema.Boolean });
type Overflow = typeof Overflow.Type;
const ScrollMessage = UiSchema.TaggedEnum({
  Measured: Overflow.fields,
  Paged: { edge: Edge },
});
const Frame = Html.ref("AstryxTabFrame", "div");
const viewportOf = (frame: HTMLElement) =>
  frame.querySelector<HTMLDivElement>(":scope > [data-tab-viewport]");
const TrackOverflow = Mount.makeStream(
  "AstryxTabStrip.TrackOverflow",
  {},
  (frame: HTMLDivElement) => {
    const strip = viewportOf(frame);
    if (strip === null) return Stream.empty;
    return Stream.callback<Overflow>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const listen = new AbortController();
          const measure = () => {
            const offset = Math.abs(strip.scrollLeft);
            Queue.offerUnsafe(queue, {
              start: offset > 1,
              end: strip.scrollWidth - strip.clientWidth - offset > 1,
            });
          };
          const reveal = (tab: Element | null) => {
            if (tab === null || strip.scrollWidth <= strip.clientWidth + 1)
              return;
            const box = strip.getBoundingClientRect();
            const target = tab.getBoundingClientRect();
            const style = getComputedStyle(strip);
            const leftInset =
              Number(style.scrollPaddingLeft.replace("px", "")) || 0;
            const rightInset =
              Number(style.scrollPaddingRight.replace("px", "")) || 0;
            const pastStart = target.left - (box.left + leftInset);
            const pastEnd = target.right - (box.right - rightInset);
            const delta =
              target.width > box.width - leftInset - rightInset
                ? style.direction === "rtl"
                  ? pastEnd
                  : pastStart
                : pastEnd > 0
                  ? pastEnd
                  : Math.min(0, pastStart);
            if (delta !== 0)
              strip.scrollBy({ left: delta, behavior: "instant" });
          };
          const visit = () => {
            reveal(
              strip.querySelector(
                '[aria-selected="true"], [aria-current="page"]',
              ),
            );
            measure();
          };
          const resize = new ResizeObserver(visit);
          const watch = () => {
            resize.disconnect();
            resize.observe(strip);
            for (const tab of strip.querySelectorAll("[data-tab-value]"))
              resize.observe(tab);
            visit();
          };
          const mutation = new MutationObserver(watch);
          mutation.observe(strip, {
            subtree: true,
            childList: true,
            attributeFilter: ["aria-selected", "aria-current"],
          });
          strip.addEventListener("scroll", measure, {
            passive: true,
            signal: listen.signal,
          });
          strip.addEventListener(
            "focusin",
            (event) => {
              if (event.target instanceof Element)
                reveal(event.target.closest("[data-tab-value]"));
            },
            { signal: listen.signal },
          );
          watch();
          return { listen, resize, mutation };
        }),
        ({ listen, resize, mutation }) =>
          Effect.sync(() => {
            listen.abort();
            resize.disconnect();
            mutation.disconnect();
          }),
      ),
    );
  },
);

const PageStrip = Command.make(
  "AstryxTabStrip.Page",
  { args: { edge: Edge, frame: Renderer.Ref } },
  ({ edge, frame }) =>
    Effect.gen(function* () {
      const result = yield* Renderer.Refs.use((refs) => refs.lookup(frame));
      if (result._tag !== "Some" || !(result.value instanceof HTMLElement))
        return;
      const node = viewportOf(result.value);
      if (node === null) return;
      const sign = getComputedStyle(node).direction === "rtl" ? -1 : 1;
      node.scrollBy({
        left: (edge === "start" ? -1 : 1) * sign * node.clientWidth * 0.8,
      });
    }),
);

const HeldOverflow = Html.component({
  name: "AstryxTabStripOverflow",
  props: Schema.Struct({ frameKey: Schema.String }),
  model: Overflow,
  message: ScrollMessage,
  restore: false,
}).make({
  init: () => ({ start: false, end: false }),
  update: {
    Measured: ($, { start, end }) =>
      start === $.model.start && end === $.model.end
        ? $.model
        : $.evolve({ start, end }),
    Paged: ($, { edge }) =>
      $.run(
        PageStrip.make({ edge, frame: Frame.at($.props.frameKey) }).pipe(
          Command.asNoop,
        ),
      ),
  },
  parts: (p, model) => ({
    ...model,
    frame: p.part("div", (b) =>
      b
        .ref(Frame.at(p.props.frameKey))
        .onMount(
          TrackOverflow().pipe(
            Mount.map((edges) => ScrollMessage.Measured(edges)),
          ),
        ),
    ),
    page: p.part("button", (b, edge: Edge) =>
      b
        .on("mousedown", () => undefined, { preventDefault: "always" })
        .on("click", ScrollMessage.Paged({ edge })),
    ),
  }),
});

const drawTab = <M, T extends "a" | "button">(
  h: Html.H<M>,
  element: ElementOf<M, T>,
  tab: TabProps<M>,
  size: TabListSize,
  isFill: boolean,
  isSelected: boolean,
) => {
  const isDisabled = tab.disabled === true;
  const isLabelHidden = tab.isLabelHidden === true;
  const icon =
    isSelected && isRenderable(tab.selectedIcon) ? tab.selectedIcon : tab.icon;
  const stop = withStyleX(element, [
    focusOutlineStyles.focusVisible,
    tabStyles.base,
    element.tag === "button" && tabEdgeStop.stop,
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
    .onMount(PressFeedback())
    .attr(EDGE_COMP_ATTR, "");
  return withThemeProps(stop, "tab", {
    selected: isSelected ? "selected" : undefined,
    disabled: isDisabled ? "disabled" : undefined,
  }).children(
    withStyleX(elementOf(h, "span"), [
      tabStyles.hoverBg,
      sizeStyles[size],
    ]).attr("aria-hidden", "true"),
    isRenderable(icon)
      ? withStyleX(elementOf(h, "span"), [
          tabStyles.icon,
          iconSizeStyles[size],
        ]).children(icon)
      : null,
    !isLabelHidden && tab.label !== ""
      ? withStyleX(elementOf(h, "span"), tabStyles.labelContainer).children(
          withStyleX(elementOf(h, "span"), tabStyles.labelText).children(
            tab.label,
          ),
          withStyleX(elementOf(h, "span"), tabStyles.labelSizer)
            .attr("aria-hidden", "true")
            .children(tab.label),
        )
      : null,
    isRenderable(tab.endContent)
      ? withStyleX(elementOf(h, "span"), tabStyles.endContentWrapper).children(
          tab.endContent,
        )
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
};

const drawStrip = <M>(
  h: Html.H<M>,
  props: TabListLookProps & { readonly key?: string | undefined },
  strip: (element: ElementOf<M, "div">) => View.Input<M>,
) => {
  const size = props.size ?? "md";
  const isFill = props.layout === "fill";
  const edge = props.edge ?? "padded";
  const isOutset = !isFill && edge.startsWith("outset");
  const frame = () =>
    withStyleX(withThemeProps(elementOf(h, "div"), "tab-list", { size }), [
      listStyles.nav,
      tabListEdge.root,
      isFill && listStyles.fill,
      props.hasDivider === true && listStyles.divider,
      edge === "bleed" && tabListEdge.bleed,
      isOutset && edge !== "outsetEnd" && tabListEdge.outsetStart,
      isOutset && edge !== "outsetStart" && tabListEdge.outsetEnd,
      props.xstyle,
    ]).attr(EDGE_COMP_ATTR, "");
  const viewport = (overflow?: Overflow) =>
    withStyleX(withThemeProps(elementOf(h, "div"), "tab-strip", {}), [
      listStyles.strip,
      tabListEdge.strip,
      overflow !== undefined && listStyles.stripScroll,
      overflow?.start &&
        (overflow.end ? listStyles.fadeBoth : listStyles.fadeStart),
      overflow?.end && !overflow.start && listStyles.fadeEnd,
    ]).attr("data-tab-viewport", "");
  if (props.overflow === "visible") return frame().children(strip(viewport()));
  return HeldOverflow(h, {
    key: props.key,
    props: { frameKey: h.id("tab-frame", props.key) },
    view: (parts) =>
      parts.frame(frame()).children(
        strip(viewport(parts)),
        (["start", "end"] as const).map(
          (edge) =>
            parts[edge] &&
            parts
              .page(
                withStyleX(
                  withThemeProps(
                    elementOf(h, "button"),
                    "tab-scroll-button",
                    {},
                  ),
                  [
                    listStyles.arrow,
                    edge === "start"
                      ? listStyles.arrowStart
                      : listStyles.arrowEnd,
                    focusOutlineStyles.focusVisible,
                    arrowSizeStyles[size],
                  ],
                )
                  .attr("type", "button")
                  .attr("tabindex", "-1")
                  .attr("aria-hidden", "true")
                  .attr("data-tab-scroll", edge),
                edge,
              )
              .children(
                Icon(h, {
                  icon: edge === "start" ? "chevronLeft" : "chevronRight",
                  size: "sm",
                  color: "inherit",
                  xstyle: listStyles.rtl,
                }),
              ),
        ),
      ),
  });
};

/** Creates a tab strip with a codec for the kit's Tabs values. */
export const makeTabList = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const KitTabs = Tabs.makeTabs(options);
  const view = <M>(
    h: Html.H<M>,
    props: TabListProps<M, V> | TabNavigationProps<V>,
    tabs: readonly TabProps<M, V>[],
  ) => {
    const size = props.size ?? "md";
    const isFill = props.layout === "fill";
    const label = props["aria-label"] ?? "Tabs";
    if (props.role === "navigation") {
      return KitNavigationLinks.NavigationLinks(h, {
        key: props.key,
        view: (kit) =>
          kit
            .root(elementOf(h, "nav"))
            .attr("aria-label", label)
            .children(
              drawStrip(h, props, (element) =>
                element.children(
                  kit
                    .list(withStyleX(elementOf(h, "ul"), listStyles.linkList))
                    .children(
                      tabs.map((tab) => {
                        const selected = tab.value === props.props.value;
                        const link = kit.link({
                          element: elementOf(h, "a")
                            .attr("href", tab.disabled ? undefined : tab.href)
                            .attr("role", tab.disabled ? "link" : undefined)
                            .attr(
                              "aria-disabled",
                              tab.disabled ? "true" : undefined,
                            ),
                          active: selected,
                        });
                        return kit
                          .item(
                            withStyleX(elementOf(h, "li"), [
                              listStyles.linkItem,
                              tabEdgeStop.stop,
                              isFill && tabStyles.fill,
                            ]),
                          )
                          .key(tab.value)
                          .attr("data-tab-value", tab.value)
                          .children(
                            drawTab(h, link, tab, size, isFill, selected),
                          );
                      }),
                    ),
                  keyboardHint(h, "horizontal"),
                ),
              ),
            ),
      });
    }
    return KitTabs(h, {
      key: props.key,
      props: {
        ...props.props,
        tabs: tabs.map(({ value, disabled }) => ({ value, disabled })),
      },
      onEmit: props.onEmit,
      view: (kit) =>
        drawStrip(h, props, (element) =>
          kit
            .list(element)
            .attr("aria-label", label)
            .children(
              tabs.map((tab) =>
                kit.tab({
                  element: drawTab(
                    h,
                    elementOf(h, "button"),
                    tab,
                    size,
                    isFill,
                    tab.value === props.props.value,
                  ),
                  value: tab.value,
                }),
              ),
              keyboardHint(h, kit.orientation),
            ),
        ),
    });
  };
  return Object.assign(view, { Tabs: KitTabs });
};

/** A tab strip with string values. */
export const TabList = makeTabList({ value: Schema.String });
