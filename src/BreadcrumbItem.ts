// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `BreadcrumbItem`, ported from Astryx 0.7.35
 * `Breadcrumbs/BreadcrumbItem.tsx`: an `<li>` with its leading separator,
 * hidden on the first item, and its content: a link with `href`, the kit's
 * `Button` with `onPress`, a menu trigger with `menu`, or a span. The styles
 * are copied from Astryx's file, which keeps them private.
 *
 * Astryx's item reads its trail's `variant` and `separator` from a React
 * context, and finds by the DOM whether it is the last item and no item is
 * current; here `Breadcrumbs` passes them as the third argument.
 *
 * With `menu`, the item is the kit `Menu`'s trigger, drawn by
 * `DropdownMenu`'s look with its rows at `menuSize`, at least 160px wide; the
 * caller owns its open state, as with `DropdownMenu`. A menu takes the item's
 * press, so `href` and `onPress` are ignored with it, as in Astryx.
 *
 * `element` is the caller's `h.button` for an item drawn as a button (with
 * `onPress` or `menu`), to set its attributes and handlers, such as a drop
 * target's.
 *
 * Left out: the router component from `LinkProvider` (`as`); closing
 * `AppShell`'s phone drawer when an item is picked; composed menu children.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import { dropdownMenuOfSize, type DropdownMenuProps } from "./DropdownMenu.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import type { MenuSize } from "./menuRows.ts";

export type BreadcrumbsVariant = "default" | "supporting";

const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

// Copied from Astryx 0.7.35 `Breadcrumbs/BreadcrumbItem.tsx`.
const itemStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    margin: 0,
    "--separator-display": {
      default: "flex",
      ":first-child": "none",
    },
  },
  defaultSize: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  supportingSize: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  contentWrapper: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  link: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    paddingBlock: spacingVars["--spacing-1"],
    textDecoration: {
      default: "none",
      [HOVER]: {
        "@media (hover: hover)": "underline",
      },
    },
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  buttonReset: {
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    paddingInline: 0,
    margin: 0,
    font: "inherit",
  },
  defaultLink: {
    color: colorVars["--color-text-secondary"],
  },
  supportingLink: {
    color: colorVars["--color-text-secondary"],
  },
  current: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  defaultCurrent: {
    color: colorVars["--color-text-primary"],
  },
  supportingCurrent: {
    color: colorVars["--color-text-secondary"],
  },
  icon: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  chevron: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    width: typeScaleVars["--text-supporting-size"],
    height: typeScaleVars["--text-supporting-size"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  separator: {
    display: "var(--separator-display)",
    alignItems: "center",
    color: colorVars["--color-text-secondary"],
    paddingBlock: spacingVars["--spacing-1"],
    userSelect: "none",
  },
  // Astryx's `rtlStyles.mirror`.
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

/** Astryx's breadcrumb menu's least width. */
const MENU_MIN_WIDTH = 160;

/** What an item reads from its `Breadcrumbs`, which Astryx passes in a context. */
export interface BreadcrumbTrail<M, R = never> {
  readonly variant: BreadcrumbsVariant;
  readonly separator: View.Input<M, R>;
  /** The last item, when no item is current, is the current page. */
  readonly isAutoCurrent: boolean;
}

/** The kit `Menu`'s `key`, `props` and `onEmit`, and `DropdownMenu`'s rows. */
export type BreadcrumbItemMenu<M> = Omit<
  DropdownMenuProps<M>,
  "renderTrigger" | "menuWidth" | "element"
>;

export interface BreadcrumbItemProps<M, R = never> {
  /** The item's label. */
  readonly children: View.Input<M, R>;
  /** Makes the item a link to this address. */
  readonly href?: string | undefined;
  /** Marks the current page: drawn bold, with `aria-current="page"`. */
  readonly isCurrent?: boolean | undefined;
  /** Drawn before the label, such as an `Icon` of size `sm`. */
  readonly startIcon?: View.Input<M, R> | undefined;
  /** Makes the item a trigger of this menu, with a chevron. */
  readonly menu?: BreadcrumbItemMenu<M> | undefined;
  /** The menu rows' size; `sm` in a `supporting` trail, else `md`. */
  readonly menuSize?: MenuSize | undefined;
  /** The kit `Button`'s press message, for an item without `href`. */
  readonly onPress?: M | undefined;
  /** The caller's `h.button`, for an item drawn as a button. */
  readonly element?: ElementOf<M, "button"> | undefined;
}

export const BreadcrumbItemOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
  as: {
    rule: "react-runtime",
    reason: "A React router component drawn in place of the `<a>`.",
  },
} satisfies OmittedProps;

/**
 * One item of a `Breadcrumbs` trail, which draws it with its trail as the
 * third argument. Returns the `<li>`'s builder.
 */
export const BreadcrumbItem = <M, R = never>(
  h: Html.H<M>,
  props: BreadcrumbItemProps<M, R>,
  trail: BreadcrumbTrail<M, R>,
): ElementOf<M, "li", R> => {
  const isSupporting = trail.variant === "supporting";
  const isCurrent = props.isCurrent === true;
  const isAutoCurrent = props.isCurrent === undefined && trail.isAutoCurrent;
  const ariaCurrent = isCurrent || isAutoCurrent ? "page" : undefined;
  const content = [
    props.startIcon !== undefined &&
      props.startIcon !== null &&
      withStyleX(elementOf(h, "span"), itemStyles.icon).children(
        props.startIcon,
      ),
    props.children,
  ];
  const linkStyles = [
    focusOutlineStyles.focusVisible,
    itemStyles.link,
    isSupporting ? itemStyles.supportingLink : itemStyles.defaultLink,
  ];
  const buttonElement = () =>
    withStyleX(props.element ?? elementOf(h, "button"), [
      ...linkStyles,
      itemStyles.buttonReset,
    ]);
  const text = () =>
    withStyleX(elementOf(h, "span"), [
      itemStyles.contentWrapper,
      itemStyles.current,
      isSupporting ? itemStyles.supportingCurrent : itemStyles.defaultCurrent,
    ]).attr("aria-current", ariaCurrent);
  const drawMain = () => {
    const { menu } = props;
    if (menu !== undefined)
      return dropdownMenuOfSize(
        h,
        {
          ...menu,
          menuWidth: MENU_MIN_WIDTH,
          renderTrigger: ({ trigger }) =>
            withThemeProps(
              trigger({ element: buttonElement() }),
              "breadcrumb-item-menu-trigger",
              { variant: trail.variant },
            )
              .attr("aria-current", ariaCurrent)
              .children(
                ...content,
                Icon(h, {
                  icon: "chevronDown",
                  size: "xsm",
                  color: "inherit",
                  xstyle: itemStyles.chevron,
                }),
              ),
        },
        props.menuSize ?? (isSupporting ? "sm" : "md"),
      );
    if (isCurrent) return text().children(...content);
    if (props.href !== undefined)
      return withStyleX(elementOf(h, "a"), linkStyles)
        .attr("href", props.href)
        .attr("aria-current", ariaCurrent)
        .children(...content);
    if (props.onPress !== undefined)
      return KitButton.Button(h, {
        element: buttonElement(),
        onPress: props.onPress,
      })
        .attr("aria-current", ariaCurrent)
        .children(...content);
    return text().children(...content);
  };
  return withStyleX(
    withThemeProps(elementOf(h, "li"), "breadcrumb-item", {
      variant: trail.variant,
    }),
    [
      itemStyles.root,
      isSupporting ? itemStyles.supportingSize : itemStyles.defaultSize,
    ],
  ).children(
    withStyleX(elementOf(h, "span"), itemStyles.separator)
      .attr("aria-hidden", "true")
      .children(
        trail.separator === "/"
          ? withStyleX(elementOf(h, "span"), itemStyles.mirror).children("/")
          : trail.separator,
      ),
    drawMain(),
  );
};
