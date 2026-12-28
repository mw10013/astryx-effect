/**
 * A theme's own drawings of a control's state, as Astryx 0.7.35's
 * `Indicator/useIndicator.ts` resolves them: by name, from the nearest `Theme`.
 */

import type { IndicatorMap, IndicatorName } from "@astryxdesign/core/Indicator";
import * as stylex from "@stylexjs/stylex";
import type * as View from "effect/ui/View";

import { type ElementOf, withStyleX } from "./internal.ts";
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

/**
 * The kit's control around a theme's drawing. The kit draws a checkbox or a
 * radio on the control itself, so the control stays and only its paint goes.
 */
export const indicatorControl = <M>(
  control: ElementOf<M, "button">,
  look: stylex.StyleXArray<unknown>,
  drawing: View.Content<M>,
): ElementOf<M, "button"> =>
  withStyleX(control, [styles.control, look]).children(drawing);
