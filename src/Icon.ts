// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Icon`, ported from Astryx 0.7.35 `Icon/Icon.tsx`, in its two
 * modes. A `Glyph`, any icon library's `<svg>` read with `svg`, draws as that
 * `<svg>` with its own paint and Astryx's size, color and theme attributes.
 * A name, such as `close`, draws the glyph `themeGlyphOf` resolves as Astryx's
 * `IconFromRegistry` does: a sized `<span>` around a 1em `<svg>`. The colors
 * and the registry sizes are copied, since Astryx keeps them private; the
 * component sizes are its exported `iconSizeStyles`.
 *
 * Astryx sizes an icon by its slot, such as a Button's, when `size` is left
 * out. Effect UI has no such context, so the caller names the size.
 */

import type { IconVariant } from "@astryxdesign/core/Icon";
import {
  type IconSize,
  iconSizeStyles,
} from "@astryxdesign/core/Icon/IconSize.stylex";
import { stableClassName } from "@astryxdesign/core/naming";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import type { fallbackIcons } from "./fallbackIcons.ts";
import { drawGlyph, type Glyph } from "./glyph.ts";
import {
  type IconName,
  type NamespacedIconName,
  themeGlyphOf,
} from "./icons.ts";
import {
  classOf,
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { IconVariant, IconVariantMap } from "@astryxdesign/core/Icon";
export type { IconSize } from "@astryxdesign/core/Icon/IconSize.stylex";

// Copied from Astryx 0.7.35 `Icon/Icon.tsx`.
const styles = stylex.create({
  root: {
    flexShrink: 0,
  },
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.35 `Icon/Icon.tsx`: a name's box, whose 1em glyph
// takes the smaller side.
const registrySizeStyles = stylex.create({
  xsm: {
    width: "var(--_icon-width, 0.75rem)",
    height: "var(--_icon-height, 0.75rem)",
    fontSize: "min(var(--_icon-width, 0.75rem), var(--_icon-height, 0.75rem))",
  },
  sm: {
    width: "var(--_icon-width, 1rem)",
    height: "var(--_icon-height, 1rem)",
    fontSize: "min(var(--_icon-width, 1rem), var(--_icon-height, 1rem))",
  },
  md: {
    width: "var(--_icon-width, 1.25rem)",
    height: "var(--_icon-height, 1.25rem)",
    fontSize: "min(var(--_icon-width, 1.25rem), var(--_icon-height, 1.25rem))",
  },
  lg: {
    width: "var(--_icon-width, 1.5rem)",
    height: "var(--_icon-height, 1.5rem)",
    fontSize: "min(var(--_icon-width, 1.5rem), var(--_icon-height, 1.5rem))",
  },
});

// Copied from Astryx 0.7.35 `Icon/Icon.tsx`.
const colorStyles = stylex.create({
  primary: { color: colorVars["--color-icon-primary"] },
  secondary: { color: colorVars["--color-icon-secondary"] },
  tertiary: { color: colorVars["--color-icon-secondary"] },
  disabled: { color: colorVars["--color-icon-disabled"] },
  accent: { color: colorVars["--color-accent"] },
  info: { color: colorVars["--color-icon-info"] },
  success: { color: colorVars["--color-icon-success"] },
  error: { color: colorVars["--color-icon-error"] },
  warning: { color: colorVars["--color-icon-warning"] },
  inherit: { color: "inherit" },
  blue: { color: colorVars["--color-icon-blue"] },
  red: { color: colorVars["--color-icon-red"] },
  green: { color: colorVars["--color-icon-green"] },
  gray: { color: colorVars["--color-icon-gray"] },
  cyan: { color: colorVars["--color-icon-cyan"] },
  teal: { color: colorVars["--color-icon-teal"] },
  yellow: { color: colorVars["--color-icon-yellow"] },
  orange: { color: colorVars["--color-icon-orange"] },
  pink: { color: colorVars["--color-icon-pink"] },
  purple: { color: colorVars["--color-icon-purple"] },
});

export type IconColor = keyof typeof colorStyles;

/** A name with a built-in glyph, so it always draws. */
export type BuiltInIconName = keyof typeof fallbackIcons;

export interface IconProps<
  I extends Glyph | IconName | NamespacedIconName =
    | Glyph
    | IconName
    | NamespacedIconName,
> {
  /**
   * A glyph, such as `svg(ChevronDown)` with `ChevronDown` from
   * `lucide-static`, or a name the registered table or Astryx's fallbacks
   * resolve, such as `close`.
   */
  readonly icon: I;
  /** `inherit` by default, the text color around it. */
  readonly color?: IconColor | undefined;
  /** `md` by default. */
  readonly size?: IconSize | undefined;
  /**
   * A name's alternate artwork, which the theme's function for that name
   * draws. The app adds its theme's `iconVariants` to `IconVariantMap`.
   */
  readonly variant?: IconVariant | undefined;
  /**
   * The accessible name of an icon that means something on its own. Without
   * one, the icon is decorative and hidden from assistive tech.
   */
  readonly label?: string | undefined;
  /** StyleX styles merged after the icon's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const IconOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** The class of a name's box, for an icon built outside a view. */
export const iconBoxClass = (size: IconSize) =>
  `${stableClassName("icon")} ${classOf([styles.span, colorStyles.inherit, registrySizeStyles[size]])}`;

const a11yOf = (label: string | undefined): Readonly<Record<string, string>> =>
  label !== undefined && label !== ""
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": "true" };

const drawComponent = <M>(h: Html.H<M>, props: IconProps<Glyph>) => {
  const size = props.size ?? "md";
  const color = props.color ?? "inherit";
  return withThemeProps(
    drawGlyph(h, props.icon, a11yOf(props.label)).class(
      classOf([
        styles.root,
        colorStyles[color],
        iconSizeStyles[size],
        props.xstyle,
      ]),
    ),
    "icon",
    { size, color },
  );
};

const drawName = <M>(h: Html.H<M>, props: IconProps, glyph: Glyph) => {
  const size = props.size ?? "md";
  const color = props.color ?? "inherit";
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "icon", { size, color }),
    [styles.span, colorStyles[color], registrySizeStyles[size], props.xstyle],
  )
    .attrs(a11yOf(props.label))
    .children(
      drawGlyph(h, glyph, {
        width: "1em",
        height: "1em",
        "aria-hidden": "true",
      }),
    );
};

const drawNothing = <M>(h: Html.H<M>) =>
  elementOf(h, "span").attr("hidden", "");

/** A glyph, or a name's glyph, with Astryx's size, color and theme attributes. */
export function Icon<M>(
  h: Html.H<M>,
  props: IconProps<Glyph>,
): ReturnType<typeof drawComponent<M>>;
export function Icon<M>(
  h: Html.H<M>,
  props: IconProps<BuiltInIconName>,
): ReturnType<typeof drawName<M>>;
export function Icon<M>(
  h: Html.H<M>,
  props: IconProps<Glyph | BuiltInIconName>,
): ReturnType<typeof drawComponent<M>> | ReturnType<typeof drawName<M>>;
/** A name no table holds draws nothing, as Astryx's does. */
export function Icon<M>(
  h: Html.H<M>,
  props: IconProps,
): ReturnType<typeof drawComponent<M>> | ReturnType<typeof drawName<M>> | null;
export function Icon<M>(h: Html.H<M>, props: IconProps) {
  const { icon } = props;
  if (typeof icon !== "string") return drawComponent(h, { ...props, icon });
  const { size = "md", variant } = props;
  const glyph = themeGlyphOf(h, icon, { size, variant });
  if (glyph === undefined) return null;
  return glyph === null ? drawNothing(h) : drawName(h, props, glyph);
}
