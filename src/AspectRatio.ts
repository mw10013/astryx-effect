// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AspectRatio`, ported from Astryx 0.7.19
 * `AspectRatio/AspectRatio.tsx`. Its styles are copied, since Astryx keeps
 * them private. The ratio is a dynamic StyleX style, as Astryx's is, so an
 * `xstyle` `aspectRatio` can still override it.
 *
 * Astryx draws two boxes: the ratio box, with `xstyle`, and a child box that
 * fills it and lays out `children` by `fit`. The port returns the ratio box's
 * builder with `children` drawn in the child box.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type AspectRatioShape = "rectangle" | "ellipse";

export type AspectRatioFit = "cover" | "contain" | "center";

// Copied from Astryx 0.7.19 `AspectRatio/AspectRatio.tsx`.
const styles = stylex.create({
  container: {
    position: "relative",
    width: "100%",
    overflow: "clip",
    minHeight: 0,
    flexShrink: 0,
  },
  ellipse: {
    borderRadius: "50%",
  },
  child: {
    position: "absolute",
    top: 0,
    insetInlineStart: 0,
    width: "100%",
    height: "100%",
  },
  childCenter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  // `object-fit` applies only on the replaced element, and StyleX has no
  // child selector: `:not([stylex-hack])` always matches, so StyleX emits
  // `.x:not([stylex-hack]) > *`.
  childFill: {
    ":not([stylex-hack]) > *": {
      width: "100%",
      height: "100%",
    },
  },
  childCover: {
    ":not([stylex-hack]) > :is(img, video)": {
      objectFit: "cover",
    },
  },
  childContain: {
    ":not([stylex-hack]) > :is(img, video)": {
      objectFit: "contain",
    },
  },
});

const dynamicStyles = stylex.create({
  ratio: (ratio: number) => ({
    aspectRatio: ratio,
  }),
});

export interface AspectRatioProps {
  /** Width over height: `16 / 9`, `4 / 3`, `1`. */
  readonly ratio: number;
  /** `rectangle` by default; `ellipse` clips the box to an ellipse. */
  readonly shape?: AspectRatioShape | undefined;
  /**
   * `cover` and `contain` stretch the child over the box, cropping or
   * letterboxing an image or video; `center` keeps it at its own size,
   * centered. Left out, the child sizes itself.
   */
  readonly fit?: AspectRatioFit | undefined;
  /** StyleX styles merged after the box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const AspectRatioOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the box's content.",
  },
} satisfies OmittedProps;

/**
 * A box of a fixed width-to-height ratio, as wide as its container, with
 * `children` filling it. Returns the ratio box's builder, with `children`
 * drawn in the child box. Chain attributes and handlers on it, not children.
 */
export const AspectRatio = <M, R = never>(
  h: Html.H<M>,
  props: AspectRatioProps,
  children: View.Input<M, R>,
) => {
  const shape = props.shape ?? "rectangle";
  const { fit } = props;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "aspect-ratio", { shape }),
    [
      styles.container,
      dynamicStyles.ratio(props.ratio),
      shape === "ellipse" && styles.ellipse,
      props.xstyle,
    ],
  ).children(
    withStyleX(elementOf(h, "div"), [
      styles.child,
      fit === "center" && styles.childCenter,
      (fit === "cover" || fit === "contain") && styles.childFill,
      fit === "cover" && styles.childCover,
      fit === "contain" && styles.childContain,
    ])
      .attr("data-astryx-aspect-ratio-override", fit)
      .children(children),
  );
};
