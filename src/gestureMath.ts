// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a drag decides: which way it goes, how fast it was let go, which snap
 * point it lands on and what a swiped row does. The numbers are Astryx
 * 0.7.35's `motion/uikit/gestures.ts` and `motion/uikit/swipeActions.ts`, and
 * the rules its `VelocityTracker`, `resolveSnapPoint` and `useSwipeAction`.
 */

/** Pixels, from the left and the top. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export type DragAxis = "x" | "y" | "both";

/**
 * Whether a drag that went this far is this gesture's: `undefined` while it is
 * too short to tell. The longer axis decides, and `x` on a tie.
 */
export const isClaimed = (
  { x, y }: Point,
  axis: DragAxis,
  distance: number,
): boolean | undefined => {
  const [along, across] = [Math.abs(x), Math.abs(y)];
  if (Math.max(along, across) < distance) return undefined;
  return axis === "both" || axis === (along >= across ? "x" : "y");
};

/** Where the pointer was, and when, in milliseconds. */
export interface Sample extends Point {
  readonly time: number;
}

/** Adds one sample, and keeps the three a velocity needs. */
export const withSample = (
  samples: readonly Sample[],
  next: Sample,
): readonly Sample[] => {
  const last = samples.at(-1);
  if (last !== undefined) {
    if (next.time < last.time) return samples;
    if (next.x === last.x && next.y === last.y) return samples;
    if (next.time === last.time) return [...samples.slice(0, -1), next];
  }
  return [...samples.slice(-2), next];
};

const STILL_MS = 40;
const NEWEST_WEIGHT = 0.2;

/** Pixels per second when the pointer lifts at `time`; 0 after it held still. */
export const velocityAt = (samples: readonly Sample[], time: number): Point => {
  const last = samples.at(-1);
  const middle = samples.at(-2);
  const first = samples.at(-3);
  if (
    last === undefined ||
    middle === undefined ||
    first === undefined ||
    time - last.time > STILL_MS
  )
    return { x: 0, y: 0 };
  const along = (axis: "x" | "y") => {
    const newest = (last[axis] - middle[axis]) / (last.time - middle.time);
    const previous = (middle[axis] - first[axis]) / (middle.time - first.time);
    return 1000 * (NEWEST_WEIGHT * newest + (1 - NEWEST_WEIGHT) * previous);
  };
  return { x: along("x"), y: along("y") };
};

/** The speed, in pixels per second, from which a release is a flick. */
export const FLICK_VELOCITY = 1008;

const nearest = (points: readonly number[], position: number): number =>
  points.reduce(
    (best, point, index) =>
      Math.abs(point - position) <
      Math.abs((points[best] ?? Infinity) - position)
        ? index
        : best,
    0,
  );

/** The point after `position` in the direction of `velocity`, if there is one. */
const pointAhead = (
  points: readonly number[],
  position: number,
  velocity: number,
): number | undefined => {
  const direction = Math.sign(velocity);
  let ahead: number | undefined;
  for (const [index, point] of points.entries()) {
    const isAhead = (point - position) * direction > 0;
    const isCloser =
      ahead === undefined ||
      Math.abs(point - position) <
        Math.abs((points[ahead] ?? Infinity) - position);
    if (isAhead && isCloser) ahead = index;
  }
  return ahead;
};

/**
 * The index of the snap point a release lands on: the nearest, or for a flick
 * at least the next one in its direction. A release that moves back toward
 * `start`, where the drag began, returns there.
 */
export const resolveSnapPoint = ({
  snapPoints,
  position,
  velocity,
  start,
  flickVelocity = FLICK_VELOCITY,
  from,
  maxSteps,
}: {
  /** In any order. */
  readonly snapPoints: readonly number[];
  readonly position: number;
  readonly velocity: number;
  readonly start: number;
  readonly flickVelocity?: number | undefined;
  /** The index `maxSteps` counts from, in positions along the axis. */
  readonly from?: number | undefined;
  readonly maxSteps?: number | undefined;
}): number => {
  const isReturning =
    velocity !== 0 && Math.sign(velocity) === Math.sign(start - position);
  const near = nearest(snapPoints, isReturning ? start : position);
  const ahead =
    !isReturning && Math.abs(velocity) >= flickVelocity
      ? pointAhead(snapPoints, position, velocity)
      : undefined;
  const at = (index: number) => snapPoints[index] ?? 0;
  const landing =
    ahead !== undefined && (at(ahead) - at(near)) * Math.sign(velocity) > 0
      ? ahead
      : near;
  if (from === undefined || maxSteps === undefined) return landing;
  const order = snapPoints
    .map((_, index) => index)
    .toSorted((a, b) => at(a) - at(b));
  const first = Math.max(order.indexOf(from), 0);
  const last = order.indexOf(landing);
  const steps = Math.min(Math.max(last - first, -maxSteps), maxSteps);
  return order[first + steps] ?? landing;
};

export type SwipeBehavior = "reveal" | "commit";

/** A side's sizes, in pixels. Distances run from rest toward that side open. */
export interface SwipeSizes {
  /** All of the side's actions. */
  readonly open: number;
  readonly row: number;
}

const CONFIRM_INSET = 29;
const CONFIRM_FRACTION = 0.69;
const OPEN_FRACTION = 0.5;
const SWIPE_VELOCITY = 48;

/** Where the row's edge rests while a full swipe is confirmed. */
export const confirmedTravel = ({ open, row }: SwipeSizes): number =>
  Math.max(open, row - CONFIRM_INSET);

/** How far the finger drags the row to confirm a full swipe. */
export const confirmTravel = (sizes: SwipeSizes): number =>
  sizes.open + (confirmedTravel(sizes) - sizes.open) * CONFIRM_FRACTION;

/** What a row does when the finger lets it go. */
export const swipeRelease = ({
  travel,
  velocity,
  isConfirmed,
  wasConfirmed,
  behavior,
  open,
}: {
  readonly travel: number;
  readonly velocity: number;
  readonly isConfirmed: boolean;
  /** Whether it was confirmed at any time in this drag. */
  readonly wasConfirmed: boolean;
  readonly behavior: SwipeBehavior;
  readonly open: number;
}): "perform" | "open" | "close" => {
  if (isConfirmed) return "perform";
  if (behavior === "commit" || wasConfirmed) return "close";
  if (Math.abs(velocity) >= SWIPE_VELOCITY)
    return velocity > 0 ? "open" : "close";
  return travel >= open * OPEN_FRACTION ? "open" : "close";
};
