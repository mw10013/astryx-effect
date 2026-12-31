// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

import { followPan } from "./panGesture.ts";

// Geometry and release rule adapted from Astryx 0.7.35 Switch/switchTouch.ts.
const followThumb = (
  button: HTMLElement,
  thumb: HTMLElement,
  checked: boolean,
) => {
  let direction = 1;
  let travel = 0;
  let threshold = 0;
  let initial = 0;
  let armed = false;
  let flipped = false;
  let returned = false;
  const reset = () => {
    thumb.style.transitionProperty = "";
    thumb.style.scale = "";
    thumb.style.translate = "";
    thumb.style.boxShadow = "";
    button.style.removeProperty("--switch-fade");
  };
  const move = (x: number) => {
    const distance = direction * x;
    if (distance < 0 && flipped) returned = true;
    if (armed && distance >= threshold) {
      flipped = true;
      returned = false;
    }
    armed = distance >= threshold;
    const progress = Math.min(1, Math.max(0, distance / threshold));
    thumb.style.translate = `${String(direction * progress * travel)}px`;
    button.style.setProperty(
      "--switch-fade",
      String(checked ? 1 - progress : progress),
    );
  };
  const pan = followPan(
    button,
    { axis: "x", pointers: ["touch"] },
    {
      onPress: () => {
        const inset = Math.max(
          0,
          (button.clientHeight - thumb.offsetHeight) / 2,
        );
        direction =
          (getComputedStyle(button).direction === "rtl" ? -1 : 1) *
          (checked ? -1 : 1);
        threshold = Math.max(1, button.clientWidth - thumb.offsetWidth);
        travel = Math.max(0, button.clientWidth - button.clientHeight);
        armed = false;
        flipped = false;
        returned = false;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          thumb.style.scale = String(
            1 + inset / Math.max(thumb.offsetWidth, thumb.offsetHeight),
          );
          thumb.style.boxShadow = "0 2px 4px rgb(0 0 0 / 25%)";
        }
      },
      onStart: ({ x }) => {
        thumb.style.transitionProperty = "scale, box-shadow";
        initial = x;
        move(x);
        return "take";
      },
      onMove: ({ x }) => {
        move(initial + x);
      },
      onEnd: ({ moved }) => {
        move(initial + moved.x);
        reset();
        if (!returned) button.click();
      },
      onNoDrag: reset,
      onCancel: reset,
    },
  );
  return () => {
    pan.stop();
    reset();
  };
};

export const SwitchTouch = Mount.make(
  "Switch.Touch",
  {
    args: { checked: Schema.Boolean, interactive: Schema.Boolean },
  },
  (thumb: HTMLSpanElement, _args, changes) =>
    Effect.scoped(
      Effect.gen(function* () {
        let stop: (() => void) | undefined;
        yield* Effect.addFinalizer(() => Effect.sync(() => stop?.()));
        yield* Stream.runForEach(changes, ({ checked, interactive }) =>
          Effect.sync(() => {
            stop?.();
            stop =
              interactive && thumb.parentElement
                ? followThumb(thumb.parentElement, thumb, checked)
                : undefined;
          }),
        );
        return Component.noop;
      }),
    ),
);
