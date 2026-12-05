// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Link`, ported from Astryx 0.7.19 `Link/Link.tsx`: an `<a>` with
 * its label in a `Text`. The styles are copied from Astryx's file, which
 * keeps them private; the focus ring and the pressed overlay are Astryx's
 * exported ones. The external-link glyph is copied from Astryx's
 * `Icon/defaultIcons.tsx` and drawn at `xsm`.
 *
 * A disabled link drops its `href` and keeps its tab stop, with
 * `role="link"` and `aria-disabled`, as Astryx's does. A click handler goes
 * on the returned builder.
 *
 * Left out: the button Astryx draws for a link without `href`, which this
 * port draws as an `<a>` without `href` (use `Button` for an action); the
 * router component from `LinkProvider`; the inline box inside a clamped
 * `Text`; the touch press.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  Text,
  type TextColor,
  type TextDisplay,
  type TextSize,
  type TextType,
  type TextWeight,
} from "./Text.ts";
import { visuallyHiddenStyles } from "./visuallyHidden.ts";

export type LinkColor = TextColor;

const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

// Copied from Astryx 0.7.19 `Link/Link.tsx`.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    maxWidth: "100%",
    alignItems: "center",
    gap: spacingVars["--spacing-0-5"],
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    fontWeight: "inherit",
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
    transitionProperty: "color, text-decoration",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  truncating: {
    minWidth: 0,
  },
  label: {
    minWidth: 0,
  },
  hasUnderline: {
    textDecoration: "underline",
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
    pointerEvents: "none",
  },
  standalone: {
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
});

// Copied from Astryx 0.7.19 `Link/Link.tsx`.
const linkColorStyles = stylex.create({
  primary: {
    color: {
      default: colorVars["--color-text-primary"],
      [HOVER]: {
        "@media (hover: hover)": `color-mix(in srgb, ${colorVars["--color-text-primary"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  secondary: {
    color: {
      default: colorVars["--color-text-secondary"],
      [HOVER]: {
        "@media (hover: hover)": `color-mix(in srgb, ${colorVars["--color-text-secondary"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  disabled: {
    color: colorVars["--color-text-disabled"],
  },
  placeholder: {
    color: colorVars["--color-text-secondary"],
  },
  accent: {
    color: {
      default: colorVars["--color-text-accent"],
      [HOVER]: {
        "@media (hover: hover)": `var(--link-hover-color, color-mix(in srgb, ${colorVars["--color-text-accent"]}, ${colorVars["--color-tint-hover"]} 15%))`,
      },
    },
  },
  inherit: {
    color: "inherit",
  },
});

// Copied from Astryx 0.7.19 `Icon/Icon.tsx`: a registry icon's box at `xsm`.
const iconStyles = stylex.create({
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: "var(--_icon-width, 0.75rem)",
    height: "var(--_icon-height, 0.75rem)",
    fontSize: "min(var(--_icon-width, 0.75rem), var(--_icon-height, 0.75rem))",
    color: "inherit",
  },
});

// Copied from Astryx 0.7.19 `Icon/defaultIcons.tsx`, its three paths as one.
const EXTERNAL_LINK_GLYPH =
  "M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6 M15 3h6v6 M10 14L21 3";

const NEW_TAB_LABEL = "(opens in new tab)";

// Astryx 0.7.19 `Link/computeTargetAndRel.ts`: a new tab gets these tokens.
const BLANK_TARGET_REL_TOKENS = ["noopener", "noreferrer"] as const;

const relFor = (target: string | undefined, rel: string | undefined) => {
  if (target !== "_blank") return rel;
  const tokens = rel?.split(/\s+/u).filter(Boolean) ?? [];
  const missing = BLANK_TARGET_REL_TOKENS.filter((t) => !tokens.includes(t));
  return [...tokens, ...missing].join(" ");
};

export interface LinkProps {
  /** The accessible name, as `aria-label`, where the text alone is unclear. */
  readonly label?: string | undefined;
  readonly href?: string | undefined;
  /** Underlined at rest, not only on hover. */
  readonly hasUnderline?: boolean | undefined;
  /** Drops `href` and keeps the tab stop, faded. */
  readonly isDisabled?: boolean | undefined;
  /** Opens in a new tab, with an external-link glyph and `noopener noreferrer`. */
  readonly isExternalLink?: boolean | undefined;
  /** The hidden text after an external link; `(opens in new tab)` by default. */
  readonly newTabLabel?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  /** `true` downloads under the URL's name; a string names the file. */
  readonly download?: string | boolean | undefined;
  readonly referrerPolicy?: ReferrerPolicy | undefined;
  /** Sets the body type's size, for a link outside running text. */
  readonly isStandalone?: boolean | undefined;
  /** The label's type; `body` by default. */
  readonly type?: TextType | undefined;
  readonly size?: TextSize | undefined;
  readonly weight?: TextWeight | undefined;
  /** `accent` by default. */
  readonly color?: LinkColor | undefined;
  /** The label's display; `inline` by default. */
  readonly display?: TextDisplay | undefined;
  /** Lines shown before an ellipsis cuts the label; 0, the default, shows all. */
  readonly maxLines?: number | undefined;
  /** StyleX styles merged after the link's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const LinkOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the label.",
  },
  ref: sharedOmissions.ref,
  as: {
    rule: "react-runtime",
    reason: "A React router component drawn in place of the `<a>`.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "A click handler goes on the returned builder.",
  },
  tooltip: {
    rule: "kit-owns-it",
    reason:
      "Wrap the link in `Tooltip`, whose trigger part takes an `<a href>`.",
  },
} satisfies OmittedProps;

/**
 * A link in the theme's link color, with `children` drawn in its `Text`.
 * Returns the `<a>`'s builder; chain attributes and handlers on it, not
 * children.
 */
export const Link = <M, R = never>(
  h: Html.H<M>,
  props: LinkProps,
  children: View.Input<M, R>,
) => {
  const color = props.color ?? "accent";
  const maxLines = props.maxLines ?? 0;
  const isDisabled = props.isDisabled === true;
  const isExternal = props.isExternalLink === true;
  const target = isExternal ? "_blank" : props.target;
  const { download } = props;
  const anchor = withStyleX(
    withThemeProps(elementOf(h, "a"), "link", { color }),
    [
      focusOutlineStyles.focusVisible,
      styles.base,
      linkColorStyles[color],
      !isDisabled && interactionOverlayStyles.pressedBackgroundColor,
      props.hasUnderline === true && styles.hasUnderline,
      props.isStandalone === true && styles.standalone,
      isDisabled && styles.disabled,
      maxLines > 0 && styles.truncating,
      props.xstyle,
    ],
  ).attr("aria-label", props.label === "" ? undefined : props.label);
  const located = isDisabled
    ? anchor
        .attr("role", "link")
        .attr("aria-disabled", "true")
        .attr("tabindex", "0")
    : anchor
        .attr("href", props.href)
        .attr("target", target)
        .attr("rel", relFor(target, props.rel))
        .attr(
          "download",
          download === true ? "" : download === false ? undefined : download,
        )
        .attr("referrerpolicy", props.referrerPolicy);
  return located.children(
    Text(h, {
      type: props.type ?? "body",
      size: props.size,
      weight: props.weight,
      // Every color the root paints, the label inherits.
      color: "inherit",
      display: props.display ?? "inline",
      maxLines,
      xstyle: styles.label,
    }).children(children),
    isExternal &&
      !isDisabled &&
      withStyleX(
        withThemeProps(elementOf(h, "span"), "icon", {
          size: "xsm",
          color: "inherit",
        }),
        iconStyles.span,
      )
        .attr("aria-hidden", "true")
        .children(
          h.svg
            .attrs({
              xmlns: "http://www.w3.org/2000/svg",
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "1.5",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              width: "1em",
              height: "1em",
              "aria-hidden": "true",
            })
            .children(h.path.attr("d", EXTERNAL_LINK_GLYPH)),
        ),
    isExternal &&
      !isDisabled &&
      withStyleX(
        elementOf(h, "span"),
        visuallyHiddenStyles.visuallyHidden,
      ).children(props.newTabLabel ?? NEW_TAB_LABEL),
  );
};
