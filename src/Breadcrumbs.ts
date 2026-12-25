// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Breadcrumbs`, ported from Astryx 0.7.35
 * `Breadcrumbs/Breadcrumbs.tsx`: a `<nav>` landmark around an `<ol>` of
 * `BreadcrumbItem`s. The styles are copied from Astryx's file, which keeps
 * them private.
 *
 * The items are data, the third argument, which the trail draws with its
 * `variant` and `separator`, as Astryx's items read them from its context.
 * When no item sets `isCurrent`, the last item is the current page, as
 * Astryx's finds by the DOM after it renders; an item with
 * `isCurrent: false` opts out.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  BreadcrumbItem,
  type BreadcrumbItemProps,
  type BreadcrumbsVariant,
} from "./BreadcrumbItem.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { BreadcrumbsVariant } from "./BreadcrumbItem.ts";

// Copied from Astryx 0.7.35 `Breadcrumbs/Breadcrumbs.tsx`.
const styles = stylex.create({
  nav: {
    display: "block",
  },
  list: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    listStyle: "none",
    margin: 0,
    padding: 0,
    gap: spacingVars["--spacing-1"],
  },
});

export interface BreadcrumbsProps<M, R = never> {
  /** Drawn between items, hidden from assistive technology; `/` by default. */
  readonly separator?: View.Input<M, R> | undefined;
  /** `supporting` is smaller, in secondary text; `default` by default. */
  readonly variant?: BreadcrumbsVariant | undefined;
  /** The landmark's `aria-label`; `Breadcrumb` by default. */
  readonly label?: string | undefined;
  /** StyleX styles merged after the nav's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const BreadcrumbsOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument, each item's `BreadcrumbItem` props.",
  },
} satisfies OmittedProps;

/** A trail of links from the root to the current page. Returns the `<nav>`'s builder. */
export const Breadcrumbs = <M, R = never>(
  h: Html.H<M>,
  props: BreadcrumbsProps<M, R>,
  items: readonly BreadcrumbItemProps<M, R>[],
): ElementOf<M, "nav", R> => {
  const variant = props.variant ?? "default";
  const separator = props.separator ?? "/";
  const hasCurrent = items.some((item) => item.isCurrent === true);
  return withStyleX(
    withThemeProps(elementOf(h, "nav"), "breadcrumbs", { variant }),
    [styles.nav, props.xstyle],
  )
    .attr("aria-label", props.label ?? "Breadcrumb")
    .children(
      withStyleX(elementOf(h, "ol"), styles.list).children(
        ...items.map((item, index) =>
          BreadcrumbItem(h, item, {
            variant,
            separator,
            isAutoCurrent: !hasCurrent && index === items.length - 1,
          }),
        ),
      ),
    );
};
