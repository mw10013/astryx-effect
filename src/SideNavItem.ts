// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavItem`, a row in a `SideNav`: the look of Astryx 0.7.23
 * `SideNav/SideNavItem.tsx` on the kit's `Button`, `Collapsible`, `Popover`
 * and `Tooltip`, whose behavior is the kit's.
 *
 * With `href` the row is a link; without one, or disabled, a button. The
 * links are plain, not the kit's `NavigationLinks`, whose `ul` of `li`s can't
 * hold rows that sit anywhere among a `SideNav`'s sections and headings.
 *
 * `children` always show, or with `collapsible` show and hide in the kit's
 * `Collapsible`, whose `open` the app holds. On a collapsed `SideNav`'s rail,
 * drawn in CSS from the nav's `data-collapsed`, a row shows its icon alone.
 * The app passes `isNavCollapsed` to each top-level row, which then shows its
 * label in a `Tooltip`, or its children in a flyout, the kit's `Popover`. The
 * flyout holds its own `open` and closes on a click inside: its rows are the
 * caller's views, so the kit has no part to put on their links.
 *
 * Left out: a tooltip on hovering a disabled rail row, which takes no pointer;
 * the touch press; the small size Astryx hands the controls in `actions`,
 * which the caller sets on each; the nested group's own height motion.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import { navItemStyles } from "@astryxdesign/core/NavItem/navItemStyles.stylex";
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
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as KitPopover from "effect/ui/kit/Popover";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Tooltip } from "./Tooltip.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type SideNavItemSize = "sm" | "md" | "lg";

// Inside a collapsed `SideNav`, outside a rail row's flyout, whose rows show
// expanded as Astryx's do. `stylex.when.ancestor` has no way to stop at the
// flyout, and StyleX compiles only a literal here, so the nav is named by
// its tag and the `data-collapsed` it carries.
const RAIL = ":where(nav[data-collapsed] *):not([data-side-nav-flyout] *)";

// Copied from Astryx 0.7.23 `SideNav/SideNavItem.tsx`, with the rail look
// keyed on `RAIL` where Astryx draws a separate collapsed row.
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
      [RAIL]: "absolute",
    },
    width: {
      default: null,
      [RAIL]: 1,
    },
    height: {
      default: null,
      [RAIL]: 1,
    },
    margin: {
      default: null,
      [RAIL]: -1,
    },
    clipPath: {
      default: null,
      [RAIL]: "inset(50%)",
    },
  },
  endContent: {
    flexShrink: 0,
    display: {
      default: "flex",
      [RAIL]: "none",
    },
    alignItems: "center",
  },
  actions: {
    flexShrink: 0,
    display: {
      default: "flex",
      [RAIL]: "none",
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
      [RAIL]: "none",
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
      [RAIL]: "none",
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
  operableWhenDisabled: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    pointerEvents: "auto",
  },
  operableParentLabel: {
    color: colorVars["--color-text-secondary"],
  },
  enabledChevron: {
    color: colorVars["--color-text-primary"],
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
  // No border and no background: the flyout's popup paints them.
  popoverSurface: {
    borderRadius: radiusVars["--radius-container"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-1"],
    minWidth: 180,
  },
  popoverHeader: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-secondary"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
});

// Copied from Astryx 0.7.23 `Popover/usePopover.tsx`: the flyout's surface.
const flyoutStyles = stylex.create({
  surface: {
    position: "relative",
    backgroundColor: colorVars["--color-background-popover"],
    color: colorVars["--color-text-primary"],
    "--_popover-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_popover-radius)",
    boxShadow: shadowVars["--shadow-low"],
  },
});

// Astryx's `itemCollapsed`: on the rail a row holds its icon alone in a
// square. The row's own inline padding centres the 16px icon in it.
const railStyles = stylex.create({
  sm: {
    width: {
      default: "100%",
      [RAIL]: sizeVars["--size-element-sm"],
    },
    justifyContent: {
      default: null,
      [RAIL]: "center",
    },
  },
  md: {
    width: {
      default: "100%",
      [RAIL]: sizeVars["--size-element-md"],
    },
    justifyContent: {
      default: null,
      [RAIL]: "center",
    },
  },
  lg: {
    width: {
      default: "100%",
      [RAIL]: sizeVars["--size-element-lg"],
    },
    justifyContent: {
      default: null,
      [RAIL]: "center",
    },
  },
  // A row without an icon, and nested rows, are not on the rail.
  hidden: {
    display: {
      default: null,
      [RAIL]: "none",
    },
  },
  rootWithoutIcon: {
    display: {
      default: "flex",
      [RAIL]: "none",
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

/**
 * Each click inside the flyout's content. A listener of its own, since the
 * host gives a click only to the innermost handler, such as a row's.
 */
const PressesInside = Mount.makeStream(
  "SideNavItem.PressesInside",
  {},
  (content: HTMLElement) =>
    Stream.fromEventListener<MouseEvent>(content, "click"),
);

// Astryx's `useMenuHover` timing, where the kit's default waits 300ms and
// closes at once.
const FLYOUT_HOVER = { delay: 150, closeDelay: 200 } as const;

const FlyoutMessage = UiSchema.TaggedEnum({
  RequestedOpenFlyout: {},
  RequestedCloseFlyout: {},
});

/**
 * The kit's `Popover` with `open` in its Model, which grants each request:
 * no caller decides when a rail row's flyout shows. Its parts are the kit's,
 * and `closesOnPress`, which closes it on a press inside, as Astryx's does.
 */
const Flyout = Html.component({
  name: "SideNavItemFlyout",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: FlyoutMessage,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenFlyout: ($) => $.evolve({ open: true }),
    RequestedCloseFlyout: ($) => $.evolve({ open: false }),
  },
  parts: (p, model) =>
    p.child(KitPopover.Popover, {
      props: {
        open: model.open,
        side: "inline-end",
        align: "start",
        sideOffset: 4,
        collisionPadding: LAYER_GUTTER,
      },
      onEmit: {
        RequestedOpen: () => FlyoutMessage.RequestedOpenFlyout(),
        RequestedClose: () => FlyoutMessage.RequestedCloseFlyout(),
        Settled: () => undefined,
      },
      parts: (popover) => ({
        ...popover,
        closesOnPress: p.part("div", (div) =>
          div.onMount(
            PressesInside().pipe(
              Mount.map(() => FlyoutMessage.RequestedCloseFlyout()),
            ),
          ),
        ),
      }),
    }),
});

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
  /** A glyph before the label. */
  readonly icon?: Glyph | undefined;
  /** The glyph in place of `icon` while the item is selected. */
  readonly selectedIcon?: Glyph | undefined;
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
   * tooltip.
   */
  readonly isNavCollapsed?: boolean | undefined;
  /**
   * Names a rail row's tooltip and flyout instances under the component
   * that draws the row; the label and `href` when left out. Two rail rows
   * with the same label and `href` under one component each need one.
   */
  readonly key?: string | undefined;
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

const instanceKey = <M>(props: SideNavItemProps<M>) =>
  props.key ?? `${props.label}-${props.href ?? ""}`;

const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== "";

/**
 * How a row shows its nested rows when it does not draw them in place: a
 * collapsible row's trigger and panel, or a rail row's flyout trigger and
 * the flyout that holds them.
 */
type Disclosure<M> =
  | {
      readonly _tag: "Collapsible";
      readonly isOpen: boolean;
      readonly trigger: (
        button: ElementOf<M, "button">,
      ) => ElementOf<M, "button">;
      readonly panel: (
        group: ElementOf<M, "div">,
      ) => ElementOf<M, "div"> | undefined;
    }
  | {
      readonly _tag: "Flyout";
      readonly trigger: (
        button: ElementOf<M, "button">,
      ) => ElementOf<M, "button">;
      readonly flyout: (rows: View.Input<M>) => View.Input<M>;
    };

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
  const collapsible = disclosure?._tag === "Collapsible" ? disclosure : null;
  const flyout = disclosure?._tag === "Flyout" ? disclosure : null;
  const isOpen = collapsible?.isOpen ?? true;
  // A link row keeps its link and gets a toggle beside it; a row without one
  // is the toggle.
  const hasOwnToggle = collapsible !== null && props.href !== undefined;
  const isRowTrigger = collapsible !== null && !hasOwnToggle;
  const isRowExpandToggle = isRowTrigger && props.isNavCollapsed !== true;
  const isOperableWhenDisabled = isRowExpandToggle || flyout !== null;
  const isRowActionDisabled = isDisabled && !isOperableWhenDisabled;
  const hasRowWrapper = hasOwnToggle || hasActions;
  const icon =
    isSelected && props.selectedIcon !== undefined
      ? props.selectedIcon
      : props.icon;
  const chevron = (inRow: boolean) =>
    Icon(h, {
      icon: "chevronDown",
      xstyle: [
        styles.expandChevron,
        inRow && styles.expandChevronInRow,
        isOpen && styles.expandChevronExpanded,
        inRow && isDisabled && styles.enabledChevron,
      ],
      size: "sm",
    });
  const content = [
    icon === undefined
      ? null
      : Icon(h, {
          icon,
          size: "sm",
          color: isSelected
            ? "inherit"
            : isDisabled && flyout === null
              ? "disabled"
              : "secondary",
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
    !isRowActionDisabled && interactionOverlayStyles.backgroundColor,
    navItemStyles[size],
    isSelected && navItemStyles.selected,
    isDisabled && navItemStyles.disabled,
    isDisabled && isOperableWhenDisabled && styles.operableWhenDisabled,
    isDisabled && isRowExpandToggle && styles.operableParentLabel,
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
  const button = () =>
    KitButton.Button(h, {
      element: primary("button"),
      props: { disabled: isRowActionDisabled, focusableWhenDisabled: true },
    });
  // A rail row's flyout trigger is a button, its link or not, as Astryx's is.
  const control =
    flyout === null
      ? props.href !== undefined && !isDisabled
        ? primary("a").attr("href", props.href)
        : isRowTrigger && !isRowActionDisabled
          ? collapsible.trigger(button())
          : button()
      : flyout.trigger(button());
  const labelled =
    props.isNavCollapsed === true && icon !== undefined
      ? Tooltip(h, {
          key: `side-nav-item-${instanceKey(props)}`,
          content: props.label,
          // A hover opens the flyout, so a rail row's label shows on keyboard
          // focus alone, which opens the tooltip without its delay.
          props: {
            side: "inline-end",
            ...(flyout !== null && { delay: Number.POSITIVE_INFINITY }),
          },
          view: ({ trigger }) => trigger(control.children(...content)),
        })
      : control.children(...content);
  const row = hasRowWrapper
    ? withStyleX(themed("div"), [
        hasActions && focusOutlineStyles.focusWithinFirstChild,
        ...rowLook,
      ]).children(
        labelled,
        collapsible !== null && hasOwnToggle
          ? collapsible
              .trigger(
                withStyleX(elementOf(h, "button"), [
                  focusOutlineStyles.focusVisible,
                  styles.expandToggle,
                  interactionOverlayStyles.backgroundColor,
                  isDisabled && styles.operableWhenDisabled,
                  isDisabled && styles.enabledChevron,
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
    collapsible !== null && panelStyles.panel,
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
    ? flyout === null
      ? collapsible === null
        ? group.children(groupBody)
        : (collapsible.panel(group)?.children(groupBody) ?? null)
      : flyout.flyout(props.children)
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
  if (
    props.isNavCollapsed === true &&
    props.icon !== undefined &&
    isDrawn(props.children)
  ) {
    return withStyleX(elementOf(h, "div"), [
      styles.root,
      props.xstyle,
    ]).children(
      Flyout(h, {
        key: `side-nav-item-flyout-${instanceKey(props)}`,
        props: {},
        view: (kit) =>
          drawItem(
            h,
            { ...props, xstyle: undefined },
            {
              _tag: "Flyout",
              trigger: (button) =>
                kit.trigger({
                  element: button,
                  openOnHover: true,
                  delay: FLYOUT_HOVER.delay,
                  closeDelay: FLYOUT_HOVER.closeDelay,
                }),
              flyout: (rows) =>
                kit.portal(elementOf(h, "div"))?.children(
                  kit
                    .positioner(
                      withStyleX(elementOf(h, "div"), [
                        layerTextReset.reset,
                        overlayPaddingReset.reset,
                      ]),
                    )
                    .children(
                      withStyleX(
                        withThemeProps(
                          kit.popup(elementOf(h, "div")),
                          "popover",
                          {},
                        ),
                        [
                          surfaceEdgeStyles.edgeWithFocusRing,
                          flyoutStyles.surface,
                          layerAnimations.end,
                        ],
                      )
                        .attr("aria-label", `${props.label} submenu`)
                        .attr("data-side-nav-flyout", "")
                        .children(
                          withStyleX(kit.closesOnPress(elementOf(h, "div")), [
                            styles.popoverSurface,
                          ]).children(
                            withStyleX(elementOf(h, "div"), [
                              styles.popoverHeader,
                            ]).children(props.label),
                            rows,
                          ),
                        ),
                    ),
                ) ?? null,
            },
          ),
      }),
    );
  }
  if (collapsible === undefined) return drawItem(h, props, undefined);
  return KitCollapsible.Collapsible(h, {
    key: collapsible.key,
    props: collapsible.props,
    onEmit: collapsible.onEmit,
    view: (kit) =>
      drawItem(h, props, {
        _tag: "Collapsible",
        isOpen: kit.open,
        trigger: (button) => kit.trigger(button),
        panel: (group) => kit.panel(group),
      }),
  });
}
