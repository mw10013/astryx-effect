// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Astryx 0.7.35 Avatar/AvatarStatusDot.tsx, sized by the enclosing Avatar. */
import type { AvatarStatusDotVariant } from "@astryxdesign/core/Avatar";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export interface AvatarStatusDotProps<M> {
  readonly variant?: AvatarStatusDotVariant | undefined;
  readonly label?: string | undefined;
  readonly icon?: View.Input<M>;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const AvatarStatusDotOmittedProps = {} satisfies OmittedProps;
const styles = stylex.create({
  dot: {
    borderRadius: radiusVars["--radius-full"],
    borderStyle: "solid",
    borderColor: colorVars["--color-background-surface"],
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  success: {
    backgroundColor: colorVars["--color-success"],
    color: colorVars["--color-on-success"],
  },
  neutral: {
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-secondary"],
  },
  error: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
  },
  icon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 0,
  },
});

const dynamicStyles = stylex.create({
  size: (dotSize: number, borderWidth: number) => ({
    width: dotSize,
    height: dotSize,
    borderWidth,
  }),
  iconSize: (size: number) => ({
    width: size,
    height: size,
  }),
});

const sizes = {
  small: { dot: 10, border: 1, icon: 0, stroke: 1 },
  medium: { dot: 20, border: 2, icon: 12, stroke: 1.5 },
  large: { dot: 32, border: 4, icon: 18, stroke: 2 },
};
export const AvatarStatusDot = <M>(
  h: Html.H<M>,
  props: AvatarStatusDotProps<M>,
  avatarSize = 36,
) => {
  const { variant = "success", label, icon } = props;
  const size =
    avatarSize <= 36
      ? sizes.small
      : avatarSize <= 72
        ? sizes.medium
        : sizes.large;
  const { dot, border, stroke } = size;
  const field = dot - border * 2;
  const center = String(field / 2);
  const shape = variant === "neutral" ? "ring" : "minus";
  const glyph = () =>
    withThemeProps(
      h.svg.attr("aria-hidden", "true"),
      "avatar-status-dot-glyph",
      { shape },
    )
      .attrs({
        width: String(field),
        height: String(field),
        viewBox: `0 0 ${String(field)} ${String(field)}`,
        fill: "none",
      })
      .children(
        shape === "ring"
          ? h.circle.attrs({
              cx: center,
              cy: center,
              r: String((field - stroke) / 2),
              fill: "none",
              stroke: "currentColor",
              "stroke-width": String(stroke),
            })
          : h.line.attrs({
              x1: String(field / 8 + stroke / 2),
              y1: center,
              x2: String((field * 7) / 8 - stroke / 2),
              y2: center,
              stroke: "currentColor",
              "stroke-width": String(stroke),
              "stroke-linecap": "round",
            }),
      );
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "avatar-status-dot", { variant }),
    [
      styles.dot,
      styles[variant],
      dynamicStyles.size(dot, border),
      props.xstyle,
    ],
  )
    .attr("role", label ? "img" : undefined)
    .attr("aria-label", label)
    .children(
      size.icon > 0 && isRenderable(icon)
        ? withStyleX(elementOf(h, "span"), [
            styles.icon,
            dynamicStyles.iconSize(size.icon),
          ])
            .attr("aria-hidden", "true")
            .children(icon)
        : variant === "neutral" || variant === "error"
          ? glyph()
          : null,
    );
};
