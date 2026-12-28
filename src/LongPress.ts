// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `useLongPress`, after Astryx 0.7.35 `hooks/longPressDetector.ts`,
 * as a mount: a finger held on the element for half a second reports where.
 *
 * - One finger, and only a finger: moving it, a second one or a scroll ends
 *   the wait. A mouse has its right button.
 * - The press that was reported makes no click as it lifts, and starts no
 *   drag. The browser's own menu and text selection stay away from the finger.
 *
 * A keyboard and most screen readers have no long press: give what it does a
 * button too.
 *
 * Left out: starting a press by hand from a point, for which a mount of your
 * own takes `trackLongPress`; and `claimsPress`.
 */

import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";

import type { Point } from "./gestureMath.ts";
import { gestureStream } from "./gestureStream.ts";
import { claimPointer, releasePointer } from "./panGesture.ts";

export const TrackLongPressArgs = Schema.Struct({
  /** Milliseconds; 500 by default. */
  delay: Schema.optional(Schema.Number),
  /** How far the finger may move, in pixels; 10 by default. */
  tolerance: Schema.optional(Schema.Number),
  isDisabled: Schema.optional(Schema.Boolean),
});
export type TrackLongPressArgs = typeof TrackLongPressArgs.Type;

interface Hold {
  readonly id: number;
  readonly from: Point;
  readonly timer: number;
  readonly listeners: AbortController;
}

const HELD_STYLE = {
  userSelect: "none",
  webkitUserSelect: "none",
  webkitTouchCallout: "none",
};

const startLongPress = (
  node: HTMLElement,
  initial: TrackLongPressArgs,
  send: (at: Point) => void,
) => {
  const { ownerDocument: document } = node;
  const window = document.defaultView ?? globalThis.window;
  let args = initial;
  let hold: Hold | undefined;
  let fired: Hold | undefined;
  const before = Object.fromEntries(
    Object.keys(HELD_STYLE).map((name) => [
      name,
      node.style[name as "userSelect"],
    ]),
  );
  const gesture = new AbortController();
  const { signal } = gesture;

  const drop = () => {
    if (hold === undefined) return;
    window.clearTimeout(hold.timer);
    hold.listeners.abort();
    hold = undefined;
    Object.assign(node.style, before);
  };
  const fire = () => {
    const held = hold;
    drop();
    if (held === undefined || !claimPointer(held.id, gesture)) return;
    fired = held;
    Object.assign(node.style, HELD_STYLE);
    send(held.from);
  };
  const finish = () => {
    if (fired === undefined) return;
    releasePointer(fired.id, gesture);
    fired = undefined;
    Object.assign(node.style, before);
  };

  const down = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    if (!event.isPrimary) {
      drop();
      return;
    }
    finish();
    if (args.isDisabled === true) return;
    const delay = args.delay ?? 500;
    const tolerance = args.tolerance ?? 10;
    const { pointerId: id, clientX: x, clientY: y, timeStamp } = event;
    const listeners = new AbortController();
    const waited = window.performance.now() - timeStamp;
    hold = {
      id,
      from: { x, y },
      timer: window.setTimeout(fire, Math.max(0, delay - waited)),
      listeners,
    };
    Object.assign(node.style, HELD_STYLE);
    // The main thread can be too busy to run the timer before the finger acts.
    const listen = (type: "pointermove" | "pointerup", ends: boolean) => {
      document.addEventListener(
        type,
        (next) => {
          if (next.pointerId !== id) return;
          if (next.timeStamp - timeStamp >= delay) {
            fire();
            return;
          }
          const isAway =
            Math.abs(next.clientX - x) > tolerance ||
            Math.abs(next.clientY - y) > tolerance;
          if (ends || isAway) drop();
        },
        { signal: listeners.signal },
      );
    };
    listen("pointermove", false);
    listen("pointerup", true);
    document.addEventListener("pointercancel", drop, {
      signal: listeners.signal,
    });
    document.addEventListener(
      "pointerdown",
      (other) => {
        if (other !== event) drop();
      },
      { signal: listeners.signal },
    );
  };

  node.addEventListener("pointerdown", down, { signal });
  node.addEventListener(
    "contextmenu",
    (event) => {
      if (hold !== undefined || fired !== undefined) event.preventDefault();
    },
    { signal },
  );
  // Canceling the lift is what keeps the browser from making a click of it.
  node.addEventListener(
    "touchend",
    (event) => {
      if (fired === undefined) return;
      if (event.cancelable) event.preventDefault();
      finish();
    },
    { signal, passive: false },
  );
  node.addEventListener("touchcancel", finish, { signal });

  return {
    update: (next: TrackLongPressArgs) => {
      args = next;
      if (next.isDisabled === true) drop();
    },
    stop: () => {
      gesture.abort();
      drop();
      finish();
    },
  };
};

/** The stream of `TrackLongPress`, to merge in a mount of your own. */
export const trackLongPress = (
  node: HTMLElement,
  args: TrackLongPressArgs = {},
  changes: Stream.Stream<TrackLongPressArgs> = Stream.empty,
): Stream.Stream<Point> => gestureStream(node, args, changes, startLongPress);

/**
 * Reports `{ x, y }`, where a finger was held on its element, in pixels from
 * the viewport's left and top.
 */
export const TrackLongPress = Mount.makeStream(
  "Astryx.TrackLongPress",
  { args: TrackLongPressArgs },
  trackLongPress,
);
