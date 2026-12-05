// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavItem`, ported from Astryx 0.7.19
 * `SideNav/SideNavItem.tsx` to an Effect UI view function: a row in a
 * `SideNav`, a link with an optional icon, the label and passive end
 * content. The look is Astryx's exported `NavItem/navItemStyles.stylex.ts`,
 * with its focus ring and overlay; the row and label styles are copied, since
 * Astryx keeps them private.
 *
 * With `href`, the row is a link, and the selected one carries
 * `aria-current="page"`, as Astryx's does. Without `href`, or disabled, it is
 * a button; a disabled one keeps its tab stop with `aria-disabled`, and its
 * clicks stop at the button, as Astryx's disabled handlers stop them. A click
 * handler goes on the returned row, which a click on the link bubbles to.
 *
 * Plain links, not the kit's `NavigationLinks`: its parts are a `ul` of `li`s
 * the consumer draws inside one `view` closure, where Astryx's rows are `div`s
 * that sit anywhere among a `SideNav`'s sections and headings, and Astryx's
 * nav moves focus with Tab alone, not the arrow keys `NavigationLinks` adds.
 *
 * Nested items, `children`, sit in a `group` under the row, indented one
 * step per level. Without `collapsible` they always show, as Astryx's do with
 * `collapsible={false}`: Astryx's own default holds the open state in React,
 * which a view function has nowhere to keep. With `collapsible`, the kit's
 * `Collapsible` shows and hides them: the caller owns `props.open` and stores what `Toggled` reports. A row
 * without `href` is then the trigger itself, with a chevron at its end; a
 * link row keeps its link and gets a separate toggle button. `actions` sit at
 * the row's end, after the toggle, and the row draws the focus ring while the
 * link inside it has focus.
 *
 * On a collapsed `SideNav`'s rail, which the nav's `data-collapsed` drives in
 * CSS, the row draws its icon alone in a square, its label visually hidden so
 * it still names the row; a row without an icon, its end content, actions,
 * toggle and nested rows are not drawn. Astryx's rows read the collapsed state
 * from React context, which a view function has none of, so the caller passes
 * it to each top-level row as `isNavCollapsed`. There the link or button is
 * the trigger of a `Tooltip` holding the label, on its end side, which
 * hovering it or focusing it by keyboard shows.
 *
 * Left out: the popover that opens a collapsed row's children; hovering a
 * disabled rail row, which takes no pointer, shows no tooltip, since the kit's
 * trigger is the button and Astryx's row is not one; closing the phone drawer
 * on a click; the touch press; the small size Astryx hands the controls in
 * `actions`, which the caller sets on each; the nested group's height motion,
 * which here is the kit panel's.
 */

import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
import {
  durationVars,
  easeVars,
  radiusVars,
  sizeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";
import type { IconNode } from "lucide";

import { DefaultIcon } from "./defaultIcon.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { sideNavMarker } from "./sideNavMarker.stylex.ts";
import { Tooltip } from "./Tooltip.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type SideNavItemSize = "sm" | "md" | "lg";

// Copied from Astryx 0.7.19 `SideNav/SideNavItem.tsx`, with the rail look
// keyed on the `SideNav` root's `data-collapsed` where Astryx draws a separate collapsed row.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  // On the rail the label names the row's icon, as Astryx's `aria-label`.
  label: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    position: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "absolute",
    },
    width: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 1,
    },
    height: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 1,
    },
    margin: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: -1,
    },
    clipPath: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "inset(50%)",
    },
  },
  endContent: {
    flexShrink: 0,
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
  },
  actions: {
    flexShrink: 0,
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    pointerEvents: "auto",
  },
  childrenInner: {
    minHeight: 0,
    minWidth: 0,
  },
  expandChevron: {
    display: {
      default: "inline-flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
    justifyContent: "center",
    width: spacingVars["--spacing-6"],
    height: spacingVars["--spacing-6"],
    fontSize: "inherit",
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    flexShrink: 0,
  },
  expandChevronInRow: {
    height: "auto",
  },
  expandChevronExpanded: {
    transform: "rotate(180deg)",
  },
  expandToggle: {
    width: sizeVars["--size-element-sm"],
    height: sizeVars["--size-element-sm"],
    display: {
      default: "inline-flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
  },
  splitAction: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flex: 1,
    minWidth: 0,
    color: "inherit",
    textDecoration: "none",
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    lineHeight: "inherit",
    textAlign: "start",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
});

// Astryx's `itemCollapsed`: on the rail a row holds its icon alone in a
// square. The row's own inline padding centres the 16px icon in it.
const railStyles = stylex.create({
  sm: {
    width: {
      default: "100%",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        sizeVars["--size-element-sm"],
    },
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
  },
  md: {
    width: {
      default: "100%",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        sizeVars["--size-element-md"],
    },
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
  },
  lg: {
    width: {
      default: "100%",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        sizeVars["--size-element-lg"],
    },
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
  },
  // A row without an icon, and nested rows, are not on the rail.
  hidden: {
    display: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
  },
  rootWithoutIcon: {
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
  },
});

// Astryx's indent of a nested row, one `--spacing-6` per level, which its
// React context counts. Here each nested group adds a step to the indent its
// item's root hands down, so the levels add up without a depth prop.
const INDENT = "var(--_side-nav-item-indent, 0px)";
const indentStyles = stylex.create({
  // On the item's root: the indent its nested group starts from.
  handDown: {
    "--_side-nav-item-indent-outer": "var(--_side-nav-item-indent, 0px)",
  },
  group: {
    "--_side-nav-item-indent": `calc(var(--_side-nav-item-indent-outer, 0px) + ${spacingVars["--spacing-6"]})`,
  },
  sm: {
    paddingInlineStart: `calc(${spacingVars["--spacing-1"]} + ${INDENT})`,
  },
  md: {
    paddingInlineStart: `calc(${spacingVars["--spacing-2"]} + ${INDENT})`,
  },
  primary: {
    paddingInlineStart: INDENT,
  },
});

// The kit panel's height while it opens and closes.
const panelStyles = stylex.create({
  panel: {
    overflow: "hidden",
    height: {
      default: "var(--collapsible-panel-height)",
      ":is([data-starting-style],[data-ending-style])": 0,
    },
    transitionProperty: "height",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

/** Stops a disabled row's clicks, Enter's and Space's included, at the button. */
const StopDisabledClicks = Mount.makeStream(
  "SideNavItem.StopDisabledClicks",
  {},
  (button: HTMLButtonElement) =>
    Stream.fromEventListener<MouseEvent>(button, "click").pipe(
      Stream.tap((event) =>
        Effect.sync(() => {
          event.preventDefault();
          event.stopPropagation();
        }),
      ),
      Stream.drain,
    ),
);

/** The kit `Collapsible`'s `key`, `props` and `onEmit`. */
export type SideNavItemCollapsible<M> = Pick<
  View.Child.Options<
    KitCollapsible.CollapsibleProps,
    KitCollapsible.CollapsibleEvents,
    M
  >,
  "key" | "props" | "onEmit"
>;

export interface SideNavItemProps<M> {
  readonly label: string;
  readonly href?: string | undefined;
  /** The current page, filled in neutral and marked `aria-current="page"`. */
  readonly isSelected?: boolean | undefined;
  /** A button with `aria-disabled` that keeps its tab stop. */
  readonly isDisabled?: boolean | undefined;
  /** A Lucide glyph before the label. */
  readonly icon?: IconNode | undefined;
  /** The glyph in place of `icon` while the item is selected. */
  readonly selectedIcon?: IconNode | undefined;
  /** Passive content after the label, such as a count. */
  readonly endContent?: View.Input<M>;
  /** `md` by default. */
  readonly size?: SideNavItemSize | undefined;
  /** Controls at the row's end, such as an options menu. */
  readonly actions?: View.Input<M>;
  /** Nested rows, in a group under this one. */
  readonly children?: View.Input<M>;
  /**
   * Shows and hides `children` with the kit's `Collapsible`: its `key`,
   * `props` and `onEmit`.
   */
  readonly collapsible?: SideNavItemCollapsible<M> | undefined;
  /**
   * The `SideNav` is collapsed to its rail, the state its `collapsible`
   * holds. Pass it to the top-level rows, which then show their label in a
   * tooltip. The label and `href` name that tooltip's instance, so two such
   * rows under one component differ in one of them.
   */
  readonly isNavCollapsed?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SideNavItemOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the item is an `<a>`.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "A click handler goes on the returned row.",
  },
} satisfies OmittedProps;

const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== "";

/** What a collapsible item's row draws its trigger and panel with. */
interface Disclosure<M> {
  readonly isOpen: boolean;
  readonly trigger: (button: ElementOf<M, "button">) => ElementOf<M, "button">;
  readonly panel: (
    group: ElementOf<M, "div">,
  ) => ElementOf<M, "div"> | undefined;
}

const drawItem = <M>(
  h: Html.H<M>,
  props: SideNavItemProps<M>,
  disclosure: Disclosure<M> | undefined,
): ElementOf<M, "div"> => {
  const size = props.size ?? "md";
  const isSelected = props.isSelected === true;
  const isDisabled = props.isDisabled === true;
  const hasActions = isDrawn(props.actions);
  const hasChildren = isDrawn(props.children);
  const isOpen = disclosure?.isOpen ?? true;
  // A link row keeps its link and gets a toggle beside it; a row without one
  // is the toggle.
  const hasOwnToggle = disclosure !== undefined && props.href !== undefined;
  const isRowTrigger = disclosure !== undefined && !hasOwnToggle;
  const hasRowWrapper = hasOwnToggle || hasActions;
  const icon =
    isSelected && props.selectedIcon !== undefined
      ? props.selectedIcon
      : props.icon;
  const chevron = (inRow: boolean) =>
    DefaultIcon(h, "chevronDown", "inherit", [
      styles.expandChevron,
      inRow && styles.expandChevronInRow,
      isOpen && styles.expandChevronExpanded,
    ]);
  const content = [
    icon === undefined
      ? null
      : Icon(h, {
          icon,
          size: "sm",
          color: isSelected ? "inherit" : isDisabled ? "disabled" : "secondary",
        }),
    withStyleX(elementOf(h, "span"), [styles.label]).children(props.label),
    isDrawn(props.endContent)
      ? withStyleX(elementOf(h, "span"), [styles.endContent]).children(
          props.endContent,
        )
      : null,
    isRowTrigger ? chevron(true) : null,
  ];
  const rowLook = [
    navItemStyles.item,
    interactionOverlayStyles.backgroundColor,
    navItemStyles[size],
    isSelected && navItemStyles.selected,
    isDisabled && navItemStyles.disabled,
    railStyles[size],
  ];
  const themed = <T extends "a" | "button" | "div">(tag: T) =>
    withThemeProps(elementOf(h, tag), "side-nav-item", {
      size,
      selected: isSelected ? "selected" : undefined,
      disabled: isDisabled ? "disabled" : undefined,
    });
  const look = hasRowWrapper
    ? [
        hasActions
          ? focusOutlineStyles.suppressed
          : focusOutlineStyles.focusVisible,
        styles.splitAction,
        indentStyles.primary,
      ]
    : [
        focusOutlineStyles.focusVisible,
        ...rowLook,
        size === "sm" ? indentStyles.sm : indentStyles.md,
      ];
  const primary = <T extends "a" | "button">(tag: T) =>
    withStyleX(hasRowWrapper ? elementOf(h, tag) : themed(tag), look).attr(
      "aria-current",
      isSelected ? "page" : undefined,
    );
  const button = () => primary("button").attr("type", "button");
  const control =
    props.href !== undefined && !isDisabled
      ? primary("a").attr("href", props.href)
      : isDisabled
        ? button().attr("aria-disabled", "true").onMount(StopDisabledClicks())
        : isRowTrigger && disclosure !== undefined
          ? disclosure.trigger(button())
          : button();
  const labelled =
    props.isNavCollapsed === true && icon !== undefined
      ? Tooltip(h, {
          key: `side-nav-item-${props.label}-${props.href ?? ""}`,
          content: props.label,
          props: { side: "inline-end" },
          view: ({ trigger }) => trigger(control.children(...content)),
        })
      : control.children(...content);
  const row = hasRowWrapper
    ? withStyleX(themed("div"), [
        hasActions && focusOutlineStyles.focusWithinFirstChild,
        ...rowLook,
      ]).children(
        labelled,
        hasOwnToggle
          ? disclosure
              .trigger(
                withStyleX(elementOf(h, "button"), [
                  focusOutlineStyles.focusVisible,
                  styles.expandToggle,
                  interactionOverlayStyles.backgroundColor,
                ]).attr("type", "button"),
              )
              .attr(
                "aria-label",
                `${isOpen ? "Collapse" : "Expand"} ${props.label}`,
              )
              .children(chevron(false))
          : null,
        hasActions
          ? withStyleX(elementOf(h, "span"), [styles.actions]).children(
              props.actions,
            )
          : null,
      )
    : labelled;
  const labelId = h.id("side-nav-item-label", props.label);
  const group = withStyleX(elementOf(h, "div"), [
    indentStyles.group,
    disclosure !== undefined && panelStyles.panel,
    railStyles.hidden,
  ])
    .attr("role", "group")
    .attr("aria-labelledby", labelId);
  const groupBody = withStyleX(elementOf(h, "div"), [
    styles.childrenInner,
  ]).children(
    withStyleX(elementOf(h, "span"), [visuallyHiddenStyles.visuallyHidden])
      .attr("id", labelId)
      .attr("hidden", "")
      .children(props.label),
    props.children,
  );
  const drawnGroup = hasChildren
    ? disclosure === undefined
      ? group.children(groupBody)
      : (disclosure.panel(group)?.children(groupBody) ?? null)
    : null;
  return withStyleX(elementOf(h, "div"), [
    styles.root,
    icon === undefined && railStyles.rootWithoutIcon,
    hasChildren && indentStyles.handDown,
    props.xstyle,
  ]).children(row, drawnGroup);
};

/**
 * A side nav row with Astryx's look. Returns the row's `div` builder with
 * the link or button, and its nested rows, drawn inside; chain attributes
 * and handlers on it, not children. With `collapsible`, it returns the kit
 * `Collapsible` that draws the row.
 */
export function SideNavItem<M>(
  h: Html.H<M>,
  props: SideNavItemProps<M> & { readonly collapsible?: undefined },
): ElementOf<M, "div">;
export function SideNavItem<M>(
  h: Html.H<M>,
  props: SideNavItemProps<M>,
): View.Content<M>;
export function SideNavItem<M>(
  h: Html.H<M>,
  props: SideNavItemProps<M>,
): View.Content<M> {
  const { collapsible } = props;
  if (collapsible === undefined) return drawItem(h, props, undefined);
  return KitCollapsible.Collapsible(h, {
    key: collapsible.key,
    props: collapsible.props,
    onEmit: collapsible.onEmit,
    view: (kit) =>
      drawItem(h, props, {
        isOpen: kit.open,
        trigger: (button) => kit.trigger(button),
        panel: (group) => kit.panel(group),
      }),
  });
}
