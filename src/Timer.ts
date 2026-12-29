// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as stylex from "@stylexjs/stylex";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Text, type TextProps } from "./Text.ts";

const styles = stylex.create({
  time: { fontVariantNumeric: "tabular-nums" },
});

export interface TimerProps extends Pick<
  TextProps,
  "type" | "size" | "color" | "weight" | "xstyle"
> {
  readonly key?: string | undefined;
  readonly startTime?: number | undefined;
  readonly format?: "elapsed" | "clock" | undefined;
}

export const TimerOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

const TimerMessage = UiSchema.TaggedEnum({ Ticked: { now: Schema.Number } });
const Ticks = Html.component({
  name: "AstryxTimer",
  model: Schema.Struct({
    mountedAt: Schema.UndefinedOr(Schema.Number),
    now: Schema.UndefinedOr(Schema.Number),
  }),
  message: TimerMessage,
  restore: false,
}).make({
  init: () => ({ mountedAt: undefined, now: undefined }),
  update: ($, { now }) => $.set({ mountedAt: $.model.mountedAt ?? now, now }),
  subscriptions: () => [
    Subscription.make(
      "clock",
      Stream.fromEffectSchedule(
        Effect.map(Clock.currentTimeMillis, (now) =>
          TimerMessage.Ticked({ now }),
        ),
        Schedule.spaced("1 second"),
      ),
    ),
  ],
  parts: (_, model) => model,
});

const unit = (unit: "second" | "minute" | "hour", minimumIntegerDigits = 1) =>
  new Intl.NumberFormat(LOCALE, {
    style: "unit",
    unit,
    unitDisplay: "narrow",
    minimumIntegerDigits,
    useGrouping: false,
  });

const seconds = unit("second");
const paddedSeconds = unit("second", 2);
const minutes = unit("minute");
const paddedMinutes = unit("minute", 2);
const hours = unit("hour");
const pad = (value: number) => String(value).padStart(2, "0");

const elapsedText = (total: number, mode: "elapsed" | "clock") => {
  const hour = Math.floor(total / 3600);
  const minute = Math.floor(total / 60) % 60;
  const second = total % 60;
  if (mode === "clock")
    return hour === 0
      ? `${String(minute)}:${pad(second)}`
      : `${String(hour)}:${pad(minute)}:${pad(second)}`;
  if (hour > 0) return `${hours.format(hour)} ${paddedMinutes.format(minute)}`;
  if (minute > 0)
    return `${minutes.format(minute)} ${paddedSeconds.format(second)}`;
  return seconds.format(second);
};

/** Shows elapsed time since `startTime` or the first client clock tick. */
export const Timer = <M>(h: Html.H<M>, options: TimerProps = {}) => {
  const {
    key,
    format = "elapsed",
    startTime,
    type = "supporting",
    color = "secondary",
    size,
    weight,
    xstyle,
  } = options;
  const explicitStart =
    startTime !== undefined && Number.isFinite(startTime)
      ? startTime
      : undefined;
  return Ticks(h, {
    key,
    view: ({ mountedAt, now }) => {
      const start = explicitStart ?? mountedAt;
      const total =
        start === undefined || now === undefined
          ? 0
          : Math.max(0, Math.floor((now - start) / 1000));
      const represented =
        format === "elapsed" && total >= 3600
          ? Math.floor(total / 60) * 60
          : total;
      return withThemeProps(
        Text(h, { type, color, size, weight, xstyle }),
        "timer",
        {},
      ).children(
        withStyleX(elementOf(h, "time"), styles.time)
          .attr("datetime", `PT${String(represented)}S`)
          .attr("dir", format === "elapsed" ? "ltr" : undefined)
          .children(elapsedText(total, format)),
      );
    },
  });
};
