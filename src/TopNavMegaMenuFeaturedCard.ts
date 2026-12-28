// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TopNavMegaMenuFeaturedCard`, ported from Astryx 0.7.35
 * `TopNav/TopNavMegaMenuFeaturedCard.tsx` to an Effect UI view function: an
 * image, a title, a description and a link for a `TopNavMegaMenu`'s
 * `featured` slot. With the mega menu's `panel` its link closes the panel.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import type { TopNavMegaMenuPanel } from "./TopNavMegaMenu.ts";

// Copied from Astryx 0.7.35 `TopNav/TopNavMegaMenuFeaturedCard.tsx`, with
// `linkArrow` from there and from `utils/rtlStyles.ts`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
  },
  image: {
    width: "100%",
    height: 140,
    objectFit: "cover",
    display: "block",
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-2"],
    padding: spacingVars["--spacing-4"],
  },
  title: {
    fontSize: typeScaleVars["--text-label-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
  },
  description: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  link: {
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-accent"],
    textDecoration: "none",
  },
  linkArrow: {
    display: "inline-block",
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

export interface TopNavMegaMenuFeaturedCardProps<M, R = never> {
  readonly title: string;
  readonly description?: string | undefined;
  /** The image's URL, drawn above the body. */
  readonly image?: string | undefined;
  /** Names the image; without it the image is decorative. */
  readonly imageAlt?: string | undefined;
  /** The link's text, drawn with `linkHref`. */
  readonly linkLabel?: string | undefined;
  readonly linkHref?: string | undefined;
  /** The message a press of the link sends, as to close an app's nav drawer. */
  readonly onLinkPress?: M | undefined;
  /** Drawn below the link. */
  readonly children?: View.Input<M, R>;
  /** The mega menu's panel, which its `featured` function is given. */
  readonly panel?: TopNavMegaMenuPanel | undefined;
  /** StyleX styles merged after the card's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const TopNavMegaMenuFeaturedCardOmittedProps = {} satisfies OmittedProps;

/** A mega menu's standard featured card. Returns the root's builder. */
export const TopNavMegaMenuFeaturedCard = <M, R = never>(
  h: Html.H<M>,
  props: TopNavMegaMenuFeaturedCardProps<M, R>,
): ElementOf<M, "div", R> => {
  const { panel, image, imageAlt, linkLabel, linkHref, onLinkPress } = props;
  const link = elementOf(h, "a").attr("href", linkHref);
  const base = onLinkPress === undefined ? link : link.on("click", onLinkPress);
  const isDecorative = imageAlt === undefined || imageAlt === "";
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "top-nav-mega-menu-featured-card", {}),
    [styles.root, props.xstyle],
  ).children(
    image
      ? withStyleX(h.img, styles.image)
          .attr("src", image)
          .attr("alt", imageAlt ?? "")
          .attr("role", isDecorative ? "presentation" : undefined)
          .attr("aria-hidden", isDecorative ? "true" : undefined)
      : null,
    withStyleX(elementOf(h, "div"), styles.body).children(
      withStyleX(elementOf(h, "span"), styles.title).children(props.title),
      props.description
        ? withStyleX(elementOf(h, "span"), styles.description).children(
            props.description,
          )
        : null,
      linkLabel && linkHref
        ? withStyleX(
            panel?.link?.({ element: base, closeOnClick: true }) ?? base,
            styles.link,
          ).children(
            `${linkLabel} `,
            withStyleX(elementOf(h, "span"), styles.linkArrow).children("→"),
          )
        : null,
      props.children,
    ),
  );
};
