/**
 * Astryx's `usePanGesture` and `createPanGesture`, after Astryx 0.7.35, as a
 * mount: the element, or what is inside it, follows the pointer, and the app
 * hears where it was let go.
 *
 * `TrackPan` moves the surface itself, by `dragStyles.moves`, so a drag sends
 * no message per frame: `Started`, then `Released` or `Cancelled`, then
 * `Settled` once it rests. Keep `Released`'s `rest` as `position`. Any other
 * `position` moves the surface there, which is also how a key or a button pans
 * it: give one to whoever cannot drag.
 *
 * - `axis` leaves the other axis to the page's own scrolling.
 * - `release` says what follows: `rest` stays there, `coast` goes on with the
 *   pointer's speed until friction stops it, `return` goes back.
 * - A press stops a surface that is still moving.
 * - Under reduced motion there is no coast, and every move is a jump.
 * - What `followPan` in `panGesture.ts` says of who owns a pointer holds here.
 *
 * Differs from Astryx: no callback per move; `makeMover` and `followPan` are
 * what a mount of your own draws a move with. An element takes one mount;
 * `trackPan` is this one's stream, to merge with another.
 *
 * Left out: the pinch, the wheel, and the gesture arena's `require` and
 * `simultaneous`.
 */

import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { writeDragPosition } from "./dragPosition.ts";
import type { Point } from "./gestureMath.ts";
import { gestureStream } from "./gestureStream.ts";
import {
  type Bounds,
  clampTo,
  coastMotion,
  coastRest,
  makeMover,
  prefersReducedMotion,
  RELEASE_SPRING,
  springTo,
} from "./motion.ts";
import { followPan } from "./panGesture.ts";

export { dragStyles } from "./dragPosition.ts";

export const PanPoint = Schema.Struct({ x: Schema.Number, y: Schema.Number });
const PanLimit = Schema.Struct({
  x: Schema.optional(Schema.Number),
  y: Schema.optional(Schema.Number),
});

export const TrackPanArgs = Schema.Struct({
  /** `both` by default. */
  axis: Schema.optional(Schema.Literals(["x", "y", "both"])),
  /** Where the surface is, in pixels from where the page lays it out. */
  position: PanPoint,
  /** `rest` by default. */
  release: Schema.optional(Schema.Literals(["rest", "coast", "return"])),
  /** The least `x` and `y` a drag or a coast reaches. */
  min: Schema.optional(PanLimit),
  /** The most. */
  max: Schema.optional(PanLimit),
  isDisabled: Schema.optional(Schema.Boolean),
});
export type TrackPanArgs = typeof TrackPanArgs.Type;

export const PanEvent = UiSchema.TaggedEnum({
  Started: {},
  /**
   * Let go at `at`, at `velocity` pixels per second. It comes to rest at
   * `rest`, which is the next `position`.
   */
  Released: { at: PanPoint, velocity: PanPoint, rest: PanPoint },
  /** At rest, after a release, a cancel or a new `position`. */
  Settled: { at: PanPoint },
  /** The browser took the pointer. The surface goes back to `position`. */
  Cancelled: {},
});
export type PanEvent = typeof PanEvent.Type;

const isSame = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

const startPan = (
  node: HTMLElement,
  initial: TrackPanArgs,
  send: (event: PanEvent) => void,
) => {
  const window = node.ownerDocument.defaultView ?? globalThis.window;
  let args = initial;
  let goal: Point = initial.position;
  let origin: Point = goal;
  let isDragging = false;

  const mover = makeMover(window, goal, (at) => {
    writeDragPosition(node, at);
  });
  const bounds = (axis: "x" | "y"): Bounds => ({
    min: args.min?.[axis],
    max: args.max?.[axis],
  });
  const at = (): Point => ({
    x: mover.at("x").position,
    y: mover.at("y").position,
  });
  const settled = () => {
    send(PanEvent.Settled({ at: at() }));
  };
  const goTo = (next: Point) => {
    goal = next;
    mover.play(
      {
        x: springTo(next.x, RELEASE_SPRING),
        y: springTo(next.y, RELEASE_SPRING),
      },
      settled,
    );
  };
  const coast = (from: Point, velocity: Point) => {
    const play = (axis: "x" | "y") => ({
      motion: () =>
        coastMotion(
          { position: from[axis], velocity: velocity[axis] },
          bounds(axis),
        ),
      rest: goal[axis],
    });
    mover.play({ x: play("x"), y: play("y") }, settled);
  };
  const allowed = (point: Point): Point => {
    const axis = args.axis ?? "both";
    return {
      x: axis === "y" ? 0 : point.x,
      y: axis === "x" ? 0 : point.y,
    };
  };

  mover.set(goal);
  const follower = followPan(
    node,
    { axis: args.axis ?? "both", isDisabled: args.isDisabled },
    {
      onPress: () => {
        origin = at();
        mover.stop();
      },
      onPass: () => {
        if (isSame(at(), goal)) return;
        if (args.release === "return") {
          goTo(goal);
          return;
        }
        goal = at();
        send(
          PanEvent.Released({
            at: goal,
            velocity: { x: 0, y: 0 },
            rest: goal,
          }),
        );
        settled();
      },
      onStart: () => {
        isDragging = true;
        send(PanEvent.Started());
        return true;
      },
      onMove: (delta) => {
        const moved = allowed(delta);
        mover.set({
          x: clampTo(origin.x + moved.x, bounds("x")),
          y: clampTo(origin.y + moved.y, bounds("y")),
        });
      },
      onEnd: (release) => {
        isDragging = false;
        const from = at();
        const velocity = allowed(release.velocity);
        if (args.release === "return") {
          send(PanEvent.Released({ at: from, velocity, rest: goal }));
          goTo(goal);
          return;
        }
        const coasts =
          args.release === "coast" && !prefersReducedMotion(window);
        const rest = (axis: "x" | "y") =>
          coastRest(
            { position: from[axis], velocity: velocity[axis] },
            bounds(axis),
          );
        goal = coasts ? { x: rest("x"), y: rest("y") } : from;
        send(PanEvent.Released({ at: from, velocity, rest: goal }));
        if (coasts) coast(from, velocity);
        else settled();
      },
      onCancel: () => {
        isDragging = false;
        send(PanEvent.Cancelled());
        goTo(goal);
      },
    },
  );

  return {
    update: (next: TrackPanArgs) => {
      const isMoved = !isSame(next.position, args.position);
      args = next;
      follower.update({
        axis: next.axis ?? "both",
        isDisabled: next.isDisabled,
      });
      if (!isMoved || isSame(next.position, goal)) return;
      if (isDragging) goal = next.position;
      else goTo(next.position);
    },
    stop: () => {
      follower.stop();
      mover.stop();
    },
  };
};

/** The stream of `TrackPan`, to merge in a mount of your own. */
export const trackPan = (
  node: HTMLElement,
  args: TrackPanArgs,
  changes: Stream.Stream<TrackPanArgs> = Stream.empty,
): Stream.Stream<PanEvent> => gestureStream(node, args, changes, startPan);

/** Lets its element, or what is inside it, be dragged. */
export const TrackPan = Mount.makeStream(
  "Astryx.TrackPan",
  { args: TrackPanArgs },
  trackPan,
);
