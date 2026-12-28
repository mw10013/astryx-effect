/**
 * Astryx's `useDragToSnapPoints` and `createDragToSnapPoints`, after Astryx
 * 0.7.35, as a mount: a surface dragged along one axis that always comes to
 * rest on one of its snap points, such as a panel with three heights.
 *
 * `TrackSnapPoints` moves the surface itself, by `dragStyles.moves`, so a drag
 * sends no message per frame: `Started`, then `Released` with the `index` it
 * goes to or `Cancelled`, then `Settled`. Keep that `index`. Any other `index`
 * springs the surface there, which is also how a key or a button moves it:
 * give one to whoever cannot drag.
 *
 * - The nearest point wins; a flick goes on to the next one in its direction,
 *   and a drag let go on its way back returns to where it began.
 * - `maxSteps` keeps one drag from going past that many points, 1 for pages.
 * - Points that change under a resting surface move it at once.
 * - Under reduced motion every move is a jump.
 *
 * Differs from Astryx: a snap point is a position, not a size to resolve, and
 * the surface stops at the outermost points instead of stretching past them.
 * `resolveSnapPoint` in `gestureMath.ts` is the choice alone, for a mount that
 * scrolls instead. `trackSnapPoints` is this mount's stream, to merge with
 * another.
 */

import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { writeDragPosition } from "./dragPosition.ts";
import { type Point, resolveSnapPoint } from "./gestureMath.ts";
import { gestureStream } from "./gestureStream.ts";
import {
  CHANGE_SPRING,
  clampTo,
  makeMover,
  RELEASE_SPRING,
  type Spring,
  springTo,
} from "./motion.ts";
import { followPan } from "./panGesture.ts";

export { dragStyles } from "./dragPosition.ts";

export const TrackSnapPointsArgs = Schema.Struct({
  axis: Schema.Literals(["x", "y"]),
  /**
   * Where the surface can rest, in pixels right or down from where the page
   * lays it out, in any order.
   */
  snapPoints: Schema.NonEmptyArray(Schema.Number),
  /** The snap point it rests on. */
  index: Schema.Number,
  /** Pixels per second from which a release is a flick; 1008 by default. */
  flickVelocity: Schema.optional(Schema.Number),
  /** How many points one drag passes at most. */
  maxSteps: Schema.optional(Schema.Number),
  isDisabled: Schema.optional(Schema.Boolean),
});
export type TrackSnapPointsArgs = typeof TrackSnapPointsArgs.Type;

export const SnapPointsEvent = UiSchema.TaggedEnum({
  Started: {},
  /** Let go, and on its way to the snap point at `index`. */
  Released: { index: Schema.Number },
  /** At rest, after a release, a cancel or a new `index`. */
  Settled: { index: Schema.Number },
  /** The browser took the pointer. The surface goes back to `index`. */
  Cancelled: {},
});
export type SnapPointsEvent = typeof SnapPointsEvent.Type;

const startSnapPoints = (
  node: HTMLElement,
  initial: TrackSnapPointsArgs,
  send: (event: SnapPointsEvent) => void,
) => {
  const window = node.ownerDocument.defaultView ?? globalThis.window;
  let args = initial;
  let goal = initial.index;
  let origin = 0;
  let isDragging = false;

  const pointAt = (index: number): number =>
    args.snapPoints[
      clampTo(index, { min: 0, max: args.snapPoints.length - 1 })
    ] ?? 0;
  const along = ({ x, y }: Point) => (args.axis === "x" ? x : y);
  const mover = makeMover(window, { at: pointAt(goal) }, ({ at }) => {
    writeDragPosition(
      node,
      args.axis === "x" ? { x: at, y: 0 } : { x: 0, y: at },
    );
  });
  const goTo = (index: number, spring: Spring, velocity?: number) => {
    goal = index;
    mover.play({ at: springTo(pointAt(index), spring, { velocity }) }, () => {
      send(SnapPointsEvent.Settled({ index }));
    });
  };

  mover.set({ at: pointAt(goal) });
  const follower = followPan(node, args, {
    onPress: () => {
      origin = mover.at("at").position;
      mover.stop();
    },
    onPass: () => {
      if (origin !== pointAt(goal)) goTo(goal, RELEASE_SPRING);
    },
    onStart: () => {
      isDragging = true;
      send(SnapPointsEvent.Started());
      return true;
    },
    onMove: (moved) => {
      mover.set({
        at: clampTo(origin + along(moved), {
          min: Math.min(...args.snapPoints),
          max: Math.max(...args.snapPoints),
        }),
      });
    },
    onEnd: (release) => {
      isDragging = false;
      const velocity = along(release.velocity);
      const index = resolveSnapPoint({
        snapPoints: args.snapPoints,
        position: mover.at("at").position,
        velocity,
        start: origin,
        flickVelocity: args.flickVelocity,
        from: goal,
        maxSteps: args.maxSteps,
      });
      send(SnapPointsEvent.Released({ index }));
      goTo(index, RELEASE_SPRING, velocity);
    },
    onCancel: () => {
      isDragging = false;
      send(SnapPointsEvent.Cancelled());
      goTo(goal, RELEASE_SPRING);
    },
  });

  return {
    update: (next: TrackSnapPointsArgs) => {
      const last = args;
      args = next;
      follower.update(next);
      const isMoved = next.index !== last.index && next.index !== goal;
      if (isMoved) goal = next.index;
      if (isDragging) return;
      if (isMoved) goTo(goal, CHANGE_SPRING);
      else if (mover.isMoving()) goTo(goal, RELEASE_SPRING);
      else mover.set({ at: pointAt(goal) });
    },
    stop: () => {
      follower.stop();
      mover.stop();
    },
  };
};

/** The stream of `TrackSnapPoints`, to merge in a mount of your own. */
export const trackSnapPoints = (
  node: HTMLElement,
  args: TrackSnapPointsArgs,
  changes: Stream.Stream<TrackSnapPointsArgs> = Stream.empty,
): Stream.Stream<SnapPointsEvent> =>
  gestureStream(node, args, changes, startSnapPoints);

/** Lets its element, or what is inside it, be dragged between snap points. */
export const TrackSnapPoints = Mount.makeStream(
  "Astryx.TrackSnapPoints",
  { args: TrackSnapPointsArgs },
  trackSnapPoints,
);
