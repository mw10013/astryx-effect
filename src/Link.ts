// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Link`, ported from Astryx 0.7.35 `Link/Link.tsx`: an `<a>` with
 * its label in a `Text`. The styles are copied from Astryx's file, which
 * keeps them private; the focus ring and the pressed overlay are Astryx's
 * exported ones. A new tab's link ends in the `externalLink` glyph at
 * `xsm`.
 *
 * A disabled link drops its `href` and keeps its tab stop, with
 * `role="link"` and `aria-disabled`, as Astryx's does. A click handler goes
 * on the returned builder.
 *
 * Left out: the button Astryx draws for a link without `href`, which this
 * port draws as an `<a>` without `href` (use `Button` for an action); the
 * router component from `LinkProvider`; the inline box inside a clamped
 * `Text`.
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

import { Icon } from "./Icon.ts";
import {
  type ElementOf,
  elementOf,
  type OmittedProps,
  relFor,
  sharedOmissions,
  styleNamed,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { PressFeedback } from "./pressFeedback.ts";
import {
  Text,
  type TextColor,
  type TextDisplay,
  type TextSize,
  type TextType,
  type TextWeight,
} from "./Text.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type LinkColor = TextColor;

const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

// Copied from Astryx 0.7.35 `Link/Link.tsx`.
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
  buttonReset: {
    backgroundColor: "transparent",
    borderStyle: "none",
    padding: 0,
    textAlign: "inherit",
    pointerEvents: "auto",
    position: "relative",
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

// Copied from Astryx 0.7.35 `Link/Link.tsx`.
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

const NEW_TAB_LABEL = "(opens in new tab)";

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
      styleNamed(linkColorStyles, color),
      !isDisabled && interactionOverlayStyles.pressedBackgroundColor,
      props.hasUnderline === true && styles.hasUnderline,
      props.isStandalone === true && styles.standalone,
      isDisabled && styles.disabled,
      maxLines > 0 && styles.truncating,
      props.xstyle,
    ],
  )
    .attr("aria-label", props.label === "" ? undefined : props.label)
    .onMount(PressFeedback());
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
  const isPaintedByRoot = color in linkColorStyles;
  return located.children(
    Text(h, {
      type: props.type ?? "body",
      size: props.size,
      weight: props.weight,
      color: isPaintedByRoot ? "inherit" : color,
      display: props.display ?? "inline",
      maxLines,
      xstyle: styles.label,
    }).children(children),
    isExternal && !isDisabled && Icon(h, { icon: "externalLink", size: "xsm" }),
    isExternal &&
      !isDisabled &&
      withStyleX(
        elementOf(h, "span"),
        visuallyHiddenStyles.visuallyHidden,
      ).children(props.newTabLabel ?? NEW_TAB_LABEL),
  );
};

/**
 * Astryx's `Link` with `onClick` and no `href`: the look, on a `<button>` that
 * carries its own press and `aria-disabled`.
 */
export const linkButton = <M>(
  h: Html.H<M>,
  element: ElementOf<M, "button">,
  props: Pick<LinkProps, "isDisabled" | "xstyle" | "type" | "hasUnderline"> & {
    readonly color?: "accent" | "inherit";
  },
  label: string,
): ElementOf<M, "button"> => {
  const isDisabled = props.isDisabled === true;
  const color = props.color ?? "accent";
  return withStyleX(withThemeProps(element, "link", { color }), [
    focusOutlineStyles.focusVisible,
    styles.base,
    styles.buttonReset,
    styleNamed(linkColorStyles, color),
    props.hasUnderline && styles.hasUnderline,
    !isDisabled && interactionOverlayStyles.pressedBackgroundColor,
    isDisabled && styles.disabled,
    props.xstyle,
  ])
    .onMount(PressFeedback())
    .children(
      Text(h, {
        type: props.type,
        color: "inherit",
        xstyle: styles.label,
      }).children(label),
    );
};
