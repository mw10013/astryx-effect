// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SideNavHeading`, ported from Astryx 0.7.35
 * `SideNav/SideNavHeading.tsx` to an Effect UI view function: the product's
 * name at the top of a `SideNav`, with an optional icon, a line above and a
 * line below it, and end content. With `headingHref` the whole heading is a
 * link; beside end content, the link stops before it. The styles are copied,
 * since Astryx keeps them private.
 *
 * On a collapsed `SideNav`'s rail, which the nav's `data-collapsed` drives
 * in CSS, the heading draws its icon alone, its text visually hidden so it
 * still names the link; without an icon it is not drawn. Astryx's heading
 * reads the collapsed state from React context, which a view function has
 * none of, so the caller passes it as `isNavCollapsed`. There the link, or
 * the menu's button, is the trigger of a `Tooltip` holding the heading, on
 * its end side, which hovering it or focusing it by keyboard shows; a linked
 * heading then returns a `display: contents` box around the tooltip, which a
 * click on the link bubbles to.
 *
 * A heading with links and a menu uses a separate chevron trigger.
 * The panel anchors to that trigger. Without links the whole heading opens the menu.
 */

import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  type ElementOf,
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { navHeadingStyles, navHeadingText } from "./navHeading.ts";
import { headingMenu, type NavHeadingMenuProps } from "./NavHeadingMenu.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { sideNavMarker } from "./sideNavMarker.stylex.ts";
import { Tooltip, type TooltipTrigger } from "./Tooltip.ts";

const wrapperStyles = stylex.create({
  contents: { display: "contents" },
});

// Copied from Astryx 0.7.35 `SideNav/SideNavHeading.tsx`. On the rail the
// heading draws its icon alone, centred, with its text visually hidden so
// it still names the link; without an icon it is not on the rail.
const styles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
    gap: spacingVars["--spacing-2"],
    minHeight: spacingVars["--spacing-8"],
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
    },
    paddingInlineEnd: spacingVars["--spacing-2"],
    paddingBlock: 0,
    boxSizing: "border-box",
    textDecoration: "none",
    color: "inherit",
    cursor: "default",
  },
  icon: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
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
    overflow: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "hidden",
    },
    clipPath: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "inset(50%)",
    },
    whiteSpace: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "nowrap",
    },
  },
  linkBesideEndContent: {
    display: "flex",
    alignItems: "center",
    justifyContent: {
      default: null,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "center",
    },
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flexGrow: 1,
    minWidth: 0,
    textDecoration: "none",
    color: "inherit",
  },
  headerEndContent: {
    flexShrink: 0,
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
    alignItems: "center",
    marginInlineStart: "auto",
  },
  chevron: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: spacingVars["--spacing-7"],
    minHeight: spacingVars["--spacing-7"],
    color: colorVars["--color-icon-secondary"],
    fontSize: "inherit",
  },
  chevronGlyph: {
    fontSize: "inherit",
  },
  popoverChevron: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: spacingVars["--spacing-7"],
    minHeight: spacingVars["--spacing-7"],
    color: colorVars["--color-icon-secondary"],
    fontSize: "inherit",
    transform: "rotate(180deg)",
  },
});

// The popover content's padding plus the popover heading's margin, each
// `--spacing-1`, from Astryx's `OVERLAP_HEADING_INSET`.
const OVERLAP_HEADING_INSET = `(${spacingVars["--spacing-1"]} + ${spacingVars["--spacing-1"]})`;

// The menu's heading, the kit's trigger, and its panel. Astryx's `popover`
// and `popoverOverlap`, with the kit's `--anchor-*` for `anchor-size()`: the
// panel covers the heading, and on the rail it opens below the icon. A
// button sizes to its content, so it takes the row's width as Astryx's `div`
// does. The panel repeats the text, which the rail must not hide.
// `--_panel-overlap` is its margin on the side facing the heading, which
// `NavHeadingMenu` sets.
const menuStyles = stylex.create({
  trigger: { width: "100%" },
  panel: {
    minWidth: {
      default: `calc(var(--anchor-width) + 2 * ${OVERLAP_HEADING_INSET})`,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        "var(--anchor-width)",
    },
    "--_panel-overlap": {
      default: `calc(-1 * var(--anchor-height) - ${OVERLAP_HEADING_INSET})`,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]:
        spacingVars["--spacing-1"],
    },
    marginInlineStart: {
      default: `calc(-1 * ${OVERLAP_HEADING_INSET})`,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
  },
  panelText: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
});

// Astryx's `rootCollapsed`: a linked heading drops its inline padding on
// the rail. A heading without an icon is not on the rail.
const railStyles = stylex.create({
  link: {
    paddingInlineStart: {
      default: spacingVars["--spacing-2"],
      ":has(.astryx-nav-icon)": 0,
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
    paddingInlineEnd: {
      default: spacingVars["--spacing-2"],
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: 0,
    },
  },
  withoutIcon: {
    display: {
      default: "flex",
      [stylex.when.ancestor("[data-collapsed]", sideNavMarker)]: "none",
    },
  },
});

interface SideNavHeadingCommonProps<M, R> {
  /**
   * The instance key of its menu and its rail tooltip; `heading` by default,
   * so only siblings with the same `heading` each need a `key`.
   */
  readonly key?: string | undefined;
  /** The product's or app's name. */
  readonly heading: string;
  /** The product's or app's icon, such as a `NavIcon`. */
  readonly icon?: View.Input<M, R>;
  /** A line above the heading. */
  readonly superheading?: string | undefined;
  /** A line below the heading. */
  readonly subheading?: string | undefined;
  readonly superheadingHref?: string | undefined;
  readonly subheadingHref?: string | undefined;
  /** At the heading's end, after the text. */
  readonly headerEndContent?: View.Input<M, R>;
  /**
   * The `SideNav` is collapsed to its rail, the state its `collapsible`
   * holds. The heading then shows its text in a tooltip.
   */
  readonly isNavCollapsed?: boolean | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface SideNavHeadingProps<
  M,
  R = never,
> extends SideNavHeadingCommonProps<M, R> {
  readonly headingHref?: string | undefined;
  readonly menu?: NavHeadingMenuProps<M, R> | undefined;
}

export const SideNavHeadingOmittedProps = {
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the link is an `<a>`.",
  },
} satisfies OmittedProps;

/**
 * A side nav's heading. Without `menu` it returns its root's builder, a link
 * with `headingHref` and no end content, with every part drawn; chain
 * attributes on it, not children.
 */
export const SideNavHeading = <M, R = never>(
  h: Html.H<M>,
  props: SideNavHeadingProps<M, R>,
) => {
  const icon = isRenderable(props.icon)
    ? withStyleX(elementOf(h, "span"), [styles.icon]).children(props.icon)
    : null;
  const text = navHeadingText(h, props, styles.textContainer, null);
  const endContent = isRenderable(props.headerEndContent)
    ? withStyleX(elementOf(h, "span"), [styles.headerEndContent]).children(
        props.headerEndContent,
      )
    : null;
  const root = <T extends "a" | "div">(
    tag: T,
    look: stylex.StyleXArray<unknown>,
  ) =>
    withStyleX(withThemeProps(elementOf(h, tag), "side-nav-heading", {}), [
      look,
      icon === null && railStyles.withoutIcon,
      props.xstyle,
    ]);
  const hasLineLinks =
    props.superheadingHref !== undefined || props.subheadingHref !== undefined;
  const hasLinks = hasLineLinks || props.headingHref !== undefined;
  const linkedIcon =
    icon !== null && props.headingHref !== undefined
      ? withStyleX(elementOf(h, "a"), [
          styles.icon,
          focusOutlineStyles.focusVisible,
        ])
          .attr("href", props.headingHref)
          .attr("aria-label", props.heading)
          .children(props.icon)
      : icon;
  const collapsed = props.isNavCollapsed === true;
  if (props.menu !== undefined && hasLinks && !collapsed) {
    return headingMenu<M, R>(h, {
      key: keyOf(props),
      menu: props.menu,
      hoverDelay: 150,
      defaultCloseOnClick: false,
      trigger: (trigger) =>
        root("div", [styles.root]).children(
          linkedIcon,
          navHeadingText(
            h,
            props,
            styles.textContainer,
            withStyleX(trigger({ element: elementOf(h, "button") }), [
              styles.chevron,
              navHeadingStyles.interactive,
              focusOutlineStyles.focusVisible,
            ])
              .attr(
                "aria-label",
                props.heading ? `${props.heading}, Open menu` : "Open menu",
              )
              .children(
                Icon(h, {
                  icon: "chevronDown",
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.chevronGlyph,
                }),
              ),
            "menu",
          ),
          endContent,
        ),
      heading: [icon, navHeadingText(h, props, menuStyles.panelText, null)],
    });
  }
  if (hasLineLinks && !collapsed) {
    return root("div", [styles.root]).children(
      linkedIcon,
      navHeadingText(h, props, styles.textContainer, null, "lines"),
      endContent,
    );
  }
  if (
    props.menu !== undefined &&
    (!collapsed || props.headingHref === undefined)
  )
    return menuHeading(h, props, props.menu, icon, endContent);
  if (props.headingHref === undefined)
    return root("div", [styles.root]).children(icon, text, endContent);
  if (endContent === null) {
    const link = root("a", [
      focusOutlineStyles.focusVisible,
      styles.root,
      navHeadingStyles.menuTrigger,
      railStyles.link,
      isOnRail(props) && interactionOverlayStyles.backgroundColor,
    ])
      .attr("href", props.headingHref)
      .onMount(PressFeedback())
      .children(icon, text);
    return isOnRail(props)
      ? withStyleX(elementOf(h, "div"), wrapperStyles.contents).children(
          railTooltip(h, props, (trigger) => trigger(link)),
        )
      : link;
  }
  const link = withStyleX(elementOf(h, "a"), [
    focusOutlineStyles.focusVisible,
    styles.linkBesideEndContent,
    navHeadingStyles.menuTrigger,
    isOnRail(props) && interactionOverlayStyles.backgroundColor,
  ])
    .attr("href", props.headingHref)
    .onMount(PressFeedback())
    .children(icon, text);
  return root("div", [styles.root, railStyles.link]).children(
    isOnRail(props) ? railTooltip(h, props, (trigger) => trigger(link)) : link,
    endContent,
  );
};

const keyOf = <M, R>(props: SideNavHeadingCommonProps<M, R>) =>
  props.key ?? props.heading;

/** The rail draws the heading, its icon alone. */
const isOnRail = <M, R>(props: SideNavHeadingCommonProps<M, R>) =>
  props.isNavCollapsed === true && isRenderable(props.icon);

/** The heading's text in a tooltip on the end side of what `view` draws. */
const railTooltip = <M, R>(
  h: Html.H<M>,
  props: SideNavHeadingCommonProps<M, R>,
  view: (trigger: TooltipTrigger) => View.Input<M, R>,
) =>
  Tooltip(h, {
    key: `side-nav-heading-${keyOf(props)}`,
    content: props.heading,
    props: { side: "inline-end" },
    view: ({ trigger }) => view(trigger),
  });

/**
 * The whole heading as the menu's trigger, with its end content beside it,
 * outside the button, since end content may be a control.
 */
const menuHeading = <M, R>(
  h: Html.H<M>,
  props: SideNavHeadingCommonProps<M, R>,
  menu: NavHeadingMenuProps<M, R>,
  icon: View.Content<M, R> | null,
  endContent: View.Content<M, R> | null,
) =>
  headingMenu<M, R>(h, {
    key: keyOf(props),
    menu,
    hoverDelay: 150,
    defaultCloseOnClick: false,
    panelStyle: menuStyles.panel,
    trigger: (trigger) => {
      const button = (element: ElementOf<M, "button">) =>
        withStyleX(trigger({ element }), [
          focusOutlineStyles.focusVisible,
          endContent === null ? styles.root : styles.linkBesideEndContent,
          navHeadingStyles.menuTrigger,
          endContent === null && railStyles.link,
          endContent === null && menuStyles.trigger,
          icon === null && railStyles.withoutIcon,
          isOnRail(props) && interactionOverlayStyles.backgroundColor,
          endContent === null && props.xstyle,
        ])
          .onMount(PressFeedback())
          // The rail's icon-only button is named by the heading alone, as
          // Astryx's is.
          .attr(
            "aria-label",
            isOnRail(props) ? props.heading : `${props.heading}, Open menu`,
          )
          .children(
            icon,
            navHeadingText(
              h,
              props,
              styles.textContainer,
              withStyleX(elementOf(h, "span"), [
                styles.chevron,
                navHeadingStyles.interactive,
              ]).children(
                Icon(h, {
                  icon: "chevronDown",
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.chevronGlyph,
                }),
              ),
            ),
          );
      const themed = (element: ElementOf<M, "button">) =>
        endContent === null
          ? withThemeProps(button(element), "side-nav-heading", {})
          : button(element);
      const drawn = isOnRail(props)
        ? railTooltip(h, props, (tooltip) =>
            themed(tooltip(elementOf(h, "button"))),
          )
        : themed(elementOf(h, "button"));
      return endContent === null
        ? drawn
        : withStyleX(
            withThemeProps(elementOf(h, "div"), "side-nav-heading", {}),
            [
              styles.root,
              railStyles.link,
              icon === null && railStyles.withoutIcon,
              props.xstyle,
            ],
          ).children(drawn, endContent);
    },
    heading: [
      icon,
      navHeadingText(
        h,
        props,
        menuStyles.panelText,
        Icon(h, {
          icon: "chevronDown",
          size: "sm",
          color: "secondary",
          xstyle: styles.popoverChevron,
        }),
      ),
    ],
  });
