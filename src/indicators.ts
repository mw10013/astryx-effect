/**
 * A theme's own drawings of a control's state, by name. Ported from Astryx
 * 0.7.35 `Indicator/useIndicator.ts`.
 */

import type { IndicatorMap, IndicatorName } from "@astryxdesign/core/Indicator";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { type ElementOf, elementOf, withStyleX } from "./internal.ts";
import { scopeOf } from "./scope.ts";
import type { Indicator } from "./themeDefinition.ts";

export type { IndicatorName } from "@astryxdesign/core/Indicator";
export type { Indicator, IndicatorProps } from "./themeDefinition.ts";

/**
 * The nearest theme's drawing for `name`, or `undefined` where it has none and
 * the caller draws its own: `(indicatorOf(h, "checkbox") ?? CheckboxIndicator)(h, …)`.
 *
 * A name of an app's own is added to Astryx's `IndicatorMap` with the family
 * whose states it draws:
 *
 * ```ts
 * declare module "@astryxdesign/core/Indicator" {
 *   interface IndicatorMap { "brand-star": "singleSelection" }
 * }
 * ```
 */
export const indicatorOf = <N extends IndicatorName>(
  h: object,
  name: N,
): Indicator<IndicatorMap[N]> | undefined =>
  scopeOf(h).theme?.indicators?.[name];

const styles = stylex.create({
  drawing: { display: "contents" },
  control: {
    display: "inline-flex",
    padding: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    cursor: { default: "pointer", ":disabled": "default" },
  },
});

/** The kit's control, without its own paint, around a theme's drawing. */
export const indicatorControl = <M>(
  h: Html.H<M>,
  control: ElementOf<M, "button">,
  look: stylex.StyleXArray<unknown>,
  drawing: View.Content<M>,
): ElementOf<M, "button"> =>
  withStyleX(control, [styles.control, look]).children(
    withStyleX(elementOf(h, "span"), styles.drawing)
      .attr("aria-hidden", "true")
      .children(drawing),
  );
