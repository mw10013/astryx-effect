/**
 * A measurement within a known range, such as storage used: the kit's
 * `Meter`. Astryx has no meter, so it is drawn as `ProgressBar` draws its
 * bar, with the same label row, track, variants and marks.
 *
 * Use it for an amount that stands still, and `ProgressBar` for a task that
 * moves toward done.
 *
 * The value is the kit's: `props.value`, `props.min`, `props.max` and
 * `props.valueText`, as `effect/ui/kit/Meter` documents them.
 *
 * Left out: `ProgressBar`'s `isDisabled`.
 */

import type * as Html from "effect/ui/html/Html";
import * as KitMeter from "effect/ui/kit/Meter";

import { drawBar, type ProgressBarLookProps } from "./ProgressBar.ts";

/** The props that draw the meter, with the names `ProgressBar` gives them. */
export type MeterLookProps = Omit<ProgressBarLookProps, "isDisabled">;

/** The kit `Meter`'s `key` and `props`. */
export interface MeterProps extends MeterLookProps {
  /** Tells two meters under one parent apart. */
  readonly key?: string | undefined;
  readonly props: KitMeter.MeterProps;
}

/** The kit's `Meter` with `ProgressBar`'s look: the label row, then the track. */
export const Meter = <M>(h: Html.H<M>, props: MeterProps) =>
  KitMeter.Meter(h, {
    key: props.key,
    props: props.props,
    view: (meter) => drawBar(h, meter, props.props, props),
  });
