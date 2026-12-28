// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CollapsibleGroup`, its look ported from Astryx 0.7.35
 * `Collapsible/CollapsibleGroup.tsx` and drawn on the kit's `Accordion`. Its
 * items are Astryx's `Collapsible`s with a `value`, drawn by
 * `CollapsibleGroupItem` on the kit's `AccordionItem`.
 *
 * The behavior props, `key`, `props` and `onEmit`, are the kit's, as
 * `effect/ui/kit/Accordion` documents them: the caller owns `value`, the open
 * items, and stores what `Toggled` reports, and `multiple` lets several be
 * open. Each trigger sits in a heading, as the ARIA accordion pattern asks,
 * where Astryx draws none.
 *
 * Without dividers the group's `<div>` is `display: contents`, where Astryx
 * draws no element, so the items lay out in what the caller puts around them,
 * such as a `Card` each.
 *
 * Left out: the open and close animation.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as KitAccordion from "effect/ui/kit/Accordion";
import type * as View from "effect/ui/View";

import {
  type CollapsibleChevronPosition,
  type CollapsibleDensity,
  type CollapsibleLookProps,
  drawCollapsible,
} from "./Collapsible.ts";
import { type HeadingLevel, LEVEL_TO_TAG } from "./Heading.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type CollapsibleGroupDensity = CollapsibleDensity;

// `wrapper` is copied from Astryx 0.7.35 `Collapsible/CollapsibleGroup.tsx`.
const styles = stylex.create({
  wrapper: {
    display: "flex",
    flexDirection: "column",
  },
  contents: {
    display: "contents",
  },
});

/** The props that draw the group, with Astryx's names and values. */
export interface CollapsibleGroupLookProps {
  /** Draws a hairline between the items, which are then `balanced` by default. */
  readonly hasDividers?: boolean | undefined;
  /** The items' block padding; none when left out without dividers. */
  readonly density?: CollapsibleGroupDensity | undefined;
  /** Where the items' chevrons sit, `end` by default. */
  readonly chevronPosition?: CollapsibleChevronPosition | undefined;
  /** StyleX styles for the group's element when `hasDividers` draws one. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Accordion`'s `key`, `props` and `onEmit`. */
export type CollapsibleGroupProps<M> = CollapsibleGroupLookProps &
  Pick<
    View.Child.Options<
      KitAccordion.AccordionProps,
      KitAccordion.AccordionEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

export const CollapsibleGroupOmittedProps = {
  type: { rule: "kit-owns-it", reason: "The kit's `props.multiple`." },
  defaultValue: {
    rule: "kit-owns-it",
    reason: "The kit's accordion is controlled: the caller's `props.value`.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  children: {
    rule: "react-runtime",
    reason:
      "Items that read the group from context; the third argument draws them.",
  },
  ref: sharedOmissions.ref,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

/** What an item needs, and only a `CollapsibleGroup` around it provides. */
type InAccordion = Component.Shared<"Accordion">;

/** What a `CollapsibleGroup` hands each item it draws. */
export interface CollapsibleGroupMember {
  readonly isDivided: boolean;
  readonly density: CollapsibleGroupDensity | undefined;
  readonly chevronPosition: CollapsibleChevronPosition | undefined;
}

/**
 * The kit's `Accordion` with Astryx's look: collapsibles of which one is open
 * at a time, or several with `props.multiple`. `items` draws them, each a
 * `CollapsibleGroupItem` given the `group`.
 */
export const CollapsibleGroup = <M, R = never>(
  h: Html.H<M>,
  props: CollapsibleGroupProps<M>,
  items: (group: CollapsibleGroupMember) => View.Children<M, R>,
): View.Child<M, Types.NoInfer<Exclude<R, InAccordion>>> => {
  const isDivided = props.hasDividers === true;
  const density = props.density ?? (isDivided ? "balanced" : undefined);
  return KitAccordion.Accordion(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (accordion) =>
      accordion
        .root(
          isDivided
            ? withStyleX(
                withThemeProps(elementOf(h, "div"), "collapsible-group", {
                  density,
                }),
                [styles.wrapper, props.xstyle],
              )
            : withStyleX(elementOf(h, "div"), styles.contents),
        )
        .children(
          items({ isDivided, density, chevronPosition: props.chevronPosition }),
        ),
  });
};

/** `Collapsible`'s look props, the group, and the kit `AccordionItem`'s options. */
export type CollapsibleGroupItemProps<M, R = never> = CollapsibleLookProps<
  M,
  R
> & {
  readonly group: CollapsibleGroupMember;
  /** The level of the heading around the trigger, 3 by default. */
  readonly headingLevel?: HeadingLevel | undefined;
} & Pick<
    View.Child.Options<
      KitAccordion.AccordionItemProps,
      KitAccordion.AccordionItemEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

/**
 * One item of a `CollapsibleGroup`, open while the group's `value` lists its
 * `props.value`. It has `Collapsible`'s look, with the group's dividers and
 * density; its own `chevronPosition` wins over the group's.
 */
export const CollapsibleGroupItem = <M, R = never>(
  h: Html.H<M>,
  props: CollapsibleGroupItemProps<M, R>,
): View.Child<M, Types.NoInfer<R> | InAccordion> => {
  const { group, headingLevel = 3 } = props;
  return KitAccordion.AccordionItem(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (item) =>
      drawCollapsible(h, item, {
        ...props,
        chevronPosition: props.chevronPosition ?? group.chevronPosition,
        density: group.density,
        isDivided: group.isDivided,
        header: item.header(elementOf(h, LEVEL_TO_TAG[headingLevel])),
      }),
  });
};
