// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Icon` in component mode, ported from Astryx 0.7.19
 * `Icon/Icon.tsx`: the glyph is a Lucide `IconNode`, the icon set Astryx's
 * neutral theme draws from, drawn as Lucide draws it, with Astryx's size,
 * color and theme attributes on the `<svg>`. The colors are copied, since
 * Astryx keeps them private; the sizes are its exported `iconSizeStyles`.
 *
 * Astryx sizes an icon by its slot, such as a Button's, when `size` is left
 * out. Effect UI has no such context, so the caller names the size.
 */

import {
  type IconSize,
  iconSizeStyles,
} from "@astryxdesign/core/Icon/IconSize.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type { IconNode } from "lucide";

import {
  classOf,
  type OmittedProps,
  sharedOmissions,
  withThemeProps,
} from "./internal.ts";

export type { IconSize } from "@astryxdesign/core/Icon/IconSize.stylex";

// Copied from Astryx 0.7.19 `Icon/Icon.tsx`.
const styles = stylex.create({
  root: {
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.19 `Icon/Icon.tsx`.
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

/** The SVG attributes Lucide sets on every icon it draws. */
export const LUCIDE_ATTRIBUTES = {
  xmlns: "http://www.w3.org/2000/svg",
  width: "24",
  height: "24",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;

const SHAPES = [
  "path",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "rect",
] as const;

type Shape = (typeof SHAPES)[number];

const isShape = (tag: string): tag is Shape =>
  (SHAPES as readonly string[]).includes(tag);

export interface IconProps {
  /** The Lucide glyph, such as `ChevronDown` from `lucide`. */
  readonly icon: IconNode;
  /** `inherit` by default, the text color around it. */
  readonly color?: IconColor | undefined;
  /** `md` by default. */
  readonly size?: IconSize | undefined;
  /**
   * The accessible name of an icon that means something on its own. Without
   * one, the icon is decorative and hidden from assistive tech.
   */
  readonly label?: string | undefined;
  /** StyleX styles merged after the icon's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const IconOmittedProps = {
  variant: {
    rule: "out-of-scope",
    reason:
      "A registry glyph's variant; the glyph is a Lucide `IconNode`, and the status glyphs are in `statusIcon.ts`.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** A Lucide icon with Astryx's size, color and theme attributes. */
export const Icon = <M>(h: Html.H<M>, props: IconProps) => {
  const size = props.size ?? "md";
  const color = props.color ?? "inherit";
  const isNamed = props.label !== undefined && props.label !== "";
  return withThemeProps(
    h.svg.class(
      classOf([
        styles.root,
        colorStyles[color],
        iconSizeStyles[size],
        props.xstyle,
      ]),
    ),
    "icon",
    { size, color },
  )
    .attrs(
      isNamed
        ? { ...LUCIDE_ATTRIBUTES, role: "img", "aria-label": props.label ?? "" }
        : { ...LUCIDE_ATTRIBUTES, "aria-hidden": "true" },
    )
    .children(
      props.icon.flatMap(([tag, attributes]) =>
        isShape(tag)
          ? [
              h[tag].attrs(
                Object.fromEntries(
                  Object.entries(attributes).map(([name, value]) => [
                    name,
                    String(value),
                  ]),
                ),
              ),
            ]
          : [],
      ),
    );
};
