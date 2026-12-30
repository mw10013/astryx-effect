// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The chip `Markdown` draws for a `[id]` of its `sources`, ported from Astryx
 * 0.7.35 `Citation/Citation.tsx`, whose styles it keeps private.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitMarkdown from "effect/ui/html/Markdown";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  isRenderable,
  relFor,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `Citation/Citation.tsx`.
const styles = stylex.create({
  label: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    verticalAlign: "middle",
    height: `max(${spacingVars["--spacing-5"]}, 1lh)`,
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: typeScaleVars["--text-supporting-weight"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    borderRadius: radiusVars["--radius-element"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    paddingInline: spacingVars["--spacing-2"],
    marginInlineStart: spacingVars["--spacing-0-5"],
    textDecoration: "none",
    transitionProperty: "background-color, border-color, color",
    transitionDuration: durationVars["--duration-fast-max"],
    transitionTimingFunction: easeVars["--ease-standard"],
    maxWidth: "15em",
    overflow: "hidden",
  },
  link: { cursor: "pointer" },
  labelWithIcon: {
    paddingInlineStart: spacingVars["--spacing-0-5"],
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    minWidth: 0,
  },
  labelHover: {
    backgroundColor: {
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    color: {
      default: colorVars["--color-text-secondary"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-text-primary"],
      },
    },
  },
  number: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    verticalAlign: "super",
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    backgroundColor: colorVars["--color-accent-muted"],
    borderRadius: radiusVars["--radius-full"],
    minWidth: spacingVars["--spacing-5"],
    height: `max(${spacingVars["--spacing-5"]}, min(1lh, 1.5em))`,
    paddingInline: spacingVars["--spacing-1"],
    textDecoration: "none",
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast-max"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  numberHover: {
    backgroundColor: {
      default: colorVars["--color-accent-muted"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
  },
  iconWrap: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: spacingVars["--spacing-4"],
    height: spacingVars["--spacing-4"],
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-background-surface"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    overflow: "hidden",
    flexShrink: 0,
  },
  icon: {
    width: spacingVars["--spacing-3"],
    height: spacingVars["--spacing-3"],
  },
});

/** A source the text cites by its key in `Markdown`'s `sources`. */
export interface MarkdownSource<M = never, R = never> {
  /** The chip's text and name; the source's key by default. */
  readonly title?: string | undefined;
  /** Makes the chip a link in a new tab, for a URL the kit's Markdown allows. */
  readonly url?: string | undefined;
  /** The image URL of a favicon or logo, drawn before the title. */
  readonly src?: string | undefined;
  /** Drawn in place of `src`'s image, such as an `Icon`. */
  readonly icon?: View.Input<M, R> | undefined;
}

export interface MarkdownCitationProps<M, R = never> {
  readonly source: MarkdownSource<M, R>;
  /** The source's place in the order the text first cites them. */
  readonly number: number;
  readonly variant: "label" | "number";
}

// `Html.AriaRole` lists no digital publishing role.
const NOTE_REFERENCE = "doc-noteref" as string as Html.AriaRole;

export const markdownCitation = <M, R = never>(
  h: Html.H<M>,
  { source, number, variant }: MarkdownCitationProps<M, R>,
  look?: {
    readonly xstyle?: stylex.StyleXStyles | undefined;
    readonly "data-testid"?: string | undefined;
  },
): ElementOf<M, "a" | "span", R> => {
  const title = source.title ?? String(number);
  const href =
    source.url !== undefined && KitMarkdown.isAllowedUrl(source.url)
      ? source.url
      : undefined;
  const isLink = href !== undefined;
  const target = isLink ? "_blank" : undefined;
  const hasIcon = isRenderable(source.icon) || source.src !== undefined;
  const chip = withStyleX(
    withThemeProps(elementOf(h, isLink ? "a" : "span"), "citation", {
      variant,
    }),
    variant === "number"
      ? [
          styles.number,
          isLink && styles.numberHover,
          isLink && styles.link,
          look?.xstyle,
        ]
      : [
          styles.label,
          hasIcon && styles.labelWithIcon,
          isLink && styles.labelHover,
          isLink && styles.link,
          look?.xstyle,
        ],
  )
    .attr("data-testid", look?.["data-testid"])
    .attr("role", isLink ? NOTE_REFERENCE : "group")
    .attr("aria-label", `Citation ${String(number)}: ${title}`)
    .attr("title", title)
    .attr("href", href)
    .attr("target", target)
    .attr("rel", relFor(target, undefined));
  if (variant === "number") return chip.children(String(number));
  return chip.children(
    hasIcon &&
      withStyleX(elementOf(h, "span"), styles.iconWrap)
        .attr("aria-hidden", "true")
        .children(
          isRenderable(source.icon)
            ? source.icon
            : withStyleX(h.img, styles.icon)
                .attr("src", source.src)
                .attr("alt", ""),
        ),
    withStyleX(elementOf(h, "span"), styles.labelText).children(title),
  );
};
