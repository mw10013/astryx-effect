// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

import { distanceTo } from "./gestureMath.ts";
import { followPan } from "./panGesture.ts";
import { afterTouchClick } from "./pressFeedback.ts";

const TARGET = "button, a[href], input, label, select, textarea";

const isNearerToNeighbor = (
  button: HTMLElement,
  { clientX: x, clientY: y }: MouseEvent,
) => {
  const own = distanceTo(button, { x, y });
  return (
    own > 0 &&
    button.ownerDocument.elementsFromPoint(x, y).some((element) => {
      const target = element.matches("[data-choice-band]")
        ? element.parentElement
        : element.closest(TARGET);
      return (
        target !== null &&
        !target.contains(button) &&
        distanceTo(target, { x, y }) < own
      );
    })
  );
};

// Ported from Astryx 0.7.35 `Switch/switchTouch.ts`: the geometry and release rule.
const followThumb = (
  button: HTMLElement,
  thumb: HTMLElement,
  initialChecked: boolean,
) => {
  let checked = initialChecked;
  const listeners = new AbortController();
  let direction = 1;
  let travel = 0;
  let threshold = 0;
  let initial = 0;
  let isArmed = false;
  let isFlipped = false;
  let hasFlipped = false;
  let isNeighbors = false;
  const reset = () => {
    thumb.style.transitionProperty = "";
    thumb.style.scale = "";
    thumb.style.translate = "";
    thumb.style.boxShadow = "";
    button.style.removeProperty("--switch-fade");
  };
  const move = (x: number) => {
    const toward = direction * x;
    const isPast = toward >= threshold;
    if (isFlipped) {
      if (toward < 0) isFlipped = false;
    } else if (isArmed && isPast) {
      isFlipped = true;
      hasFlipped = true;
    }
    isArmed = isPast && !isFlipped;
    thumb.style.translate = `${String(direction * Math.min(travel, Math.max(0, toward)))}px`;
    button.style.setProperty(
      "--switch-fade",
      checked === isFlipped ? "0" : "1",
    );
  };
  const releaseTarget = () => {
    button.style.removeProperty("--switch-target-events");
  };
  const release = () => {
    afterTouchClick(releaseTarget);
  };
  button.addEventListener(
    "pointerdown",
    (event) => {
      isNeighbors = isNearerToNeighbor(button, event);
      if (!isNeighbors) return;
      button.style.setProperty("--switch-target-events", "none");
      const once = { once: true, signal: listeners.signal };
      window.addEventListener("pointerup", release, { ...once, capture: true });
      window.addEventListener("pointercancel", release, {
        ...once,
        capture: true,
      });
    },
    { capture: true, signal: listeners.signal },
  );
  const options = { axis: "x", pointers: ["touch"] } as const;
  const pan = followPan(button, options, {
    onPress: () => {
      if (isNeighbors) return;
      const inset = Math.max(0, (button.clientHeight - thumb.offsetHeight) / 2);
      direction =
        (getComputedStyle(button).direction === "rtl" ? -1 : 1) *
        (checked ? -1 : 1);
      threshold = Math.max(1, button.clientWidth - thumb.offsetWidth);
      travel = Math.max(0, button.clientWidth - button.clientHeight);
      isArmed = false;
      isFlipped = false;
      hasFlipped = false;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        thumb.style.scale = String(
          1 + inset / Math.max(thumb.offsetWidth, thumb.offsetHeight),
        );
        thumb.style.boxShadow = "0 2px 4px rgb(0 0 0 / 25%)";
      }
    },
    onStart: ({ x }) => {
      if (isNeighbors) return "leave";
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
      if (isFlipped || !hasFlipped) button.click();
    },
    onNoDrag: reset,
    onCancel: reset,
  });
  return {
    // A new follower would miss the lift's `touchend`, and the browser would
    // click again after a short drag.
    update: (next: boolean) => {
      if (next === checked) return;
      pan.update({ ...options, isDisabled: true });
      checked = next;
      pan.update(options);
    },
    stop: () => {
      listeners.abort();
      releaseTarget();
      pan.stop();
      reset();
    },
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
        let follower: ReturnType<typeof followThumb> | undefined;
        yield* Effect.addFinalizer(() => Effect.sync(() => follower?.stop()));
        yield* Stream.runForEach(changes, ({ checked, interactive }) =>
          Effect.sync(() => {
            if (!interactive) {
              follower?.stop();
              follower = undefined;
            } else if (follower) follower.update(checked);
            else if (thumb.parentElement)
              follower = followThumb(thumb.parentElement, thumb, checked);
          }),
        );
        return Component.noop;
      }),
    ),
);
