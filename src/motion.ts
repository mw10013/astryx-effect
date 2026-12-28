// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Motion over time: a spring to a value, and a coast that friction stops. The
 * formulas are Astryx 0.7.35's `motion/spring.ts` and `motion/decay.ts`.
 *
 * `makeMover` plays them on named values, one frame at a time. A new motion
 * starts from where the last one is, with its velocity unless given another.
 * Under reduced motion each ends at once.
 */

export interface Spring {
  /** Seconds one swing would take without damping: lower is faster. */
  readonly response: number;
  /** 1 settles without passing the end; lower values bounce. */
  readonly dampingRatio: number;
}

// Astryx 0.7.35 `motion/uikit/springs.ts`.
export const RELEASE_SPRING: Spring = { response: 0.5, dampingRatio: 1 };
export const CHANGE_SPRING: Spring = { response: 0.55, dampingRatio: 1 };

export interface Moving {
  readonly position: number;
  /** Per second. */
  readonly velocity: number;
}

/** A motion: where it is, `seconds` after it started. */
export type Motion = (seconds: number) => Moving;

export const springMotion = (
  { response, dampingRatio }: Spring,
  from: Moving,
  to: number,
): Motion => {
  const omega = (2 * Math.PI) / response;
  const zeta = Math.min(Math.max(dampingRatio, 0.05), 1);
  const offset = from.position - to;
  const decay = zeta * omega;
  const push = from.velocity + decay * offset;
  if (zeta === 1)
    return (seconds) => {
      const fade = Math.exp(-omega * seconds);
      return {
        position: to + (offset + push * seconds) * fade,
        velocity: (from.velocity - omega * push * seconds) * fade,
      };
    };
  const swing = omega * Math.sqrt(1 - zeta * zeta);
  return (seconds) => {
    const fade = Math.exp(-decay * seconds);
    const cos = Math.cos(swing * seconds);
    const sin = Math.sin(swing * seconds);
    return {
      position: to + fade * (offset * cos + (push / swing) * sin),
      velocity:
        fade *
        (from.velocity * cos -
          ((decay * from.velocity + omega * omega * offset) / swing) * sin),
    };
  };
};

// `UIScrollView.DecelerationRate.normal`, the part of the speed that a
// millisecond keeps, as Astryx 0.7.35 `motion/decay.ts` has it.
const FRICTION = -1000 * Math.log(0.998);

export interface Bounds {
  readonly min?: number | undefined;
  readonly max?: number | undefined;
}

export const clampTo = (
  value: number,
  { min = -Infinity, max = Infinity }: Bounds,
): number => Math.min(Math.max(value, min), max);

/** Where a coast comes to rest. */
export const coastRest = (from: Moving, bounds: Bounds = {}): number =>
  clampTo(from.position + from.velocity / FRICTION, bounds);

export const coastMotion =
  (from: Moving, bounds: Bounds = {}): Motion =>
  (seconds) => {
    const fade = Math.exp(-FRICTION * seconds);
    const free = from.position + (from.velocity * (1 - fade)) / FRICTION;
    const position = clampTo(free, bounds);
    return { position, velocity: position === free ? from.velocity * fade : 0 };
  };

export const prefersReducedMotion = (window: Window): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Playing {
  readonly motion: Motion;
  readonly rest: number;
  readonly startedAt: number;
  /** How close to `rest` counts as there. */
  readonly tolerance: number;
}

/** What a mover plays: it ends within `tolerance`, 0.1 by default, of `rest`. */
export interface Play {
  readonly motion: (from: Moving) => Motion;
  readonly rest: number;
  readonly tolerance?: number | undefined;
}

export interface Mover<K extends string> {
  /** Puts these values here at once and ends their motions. */
  readonly set: (values: Readonly<Partial<Record<K, number>>>) => void;
  /** Starts these motions. `onSettle` runs once nothing moves any more. */
  readonly play: (
    plays: Readonly<Partial<Record<K, Play>>>,
    onSettle?: () => void,
  ) => void;
  readonly at: (name: K) => Moving;
  readonly isMoving: () => boolean;
  /** Ends every motion where it is. */
  readonly stop: () => void;
}

export interface PlayOptions {
  /** Per second; what it moves at by default. */
  readonly velocity?: number | undefined;
  readonly tolerance?: number | undefined;
}

export const springTo = (
  rest: number,
  spring: Spring = CHANGE_SPRING,
  { velocity, tolerance }: PlayOptions = {},
): Play => ({
  motion: (from) =>
    springMotion(
      spring,
      { position: from.position, velocity: velocity ?? from.velocity },
      rest,
    ),
  rest,
  tolerance,
});

const STILL: Moving = { position: 0, velocity: 0 };

/**
 * Holds one number per name and calls `write` with all of them whenever one
 * changes.
 */
export const makeMover = <const K extends string>(
  window: Window,
  start: Readonly<Record<K, number>>,
  write: (values: Readonly<Record<K, number>>) => void,
): Mover<K> => {
  const values: Record<K, number> = { ...start };
  const playing = new Map<K, Playing>();
  let frame: number | undefined;
  let settled: (() => void) | undefined;

  const now = () => window.performance.now();
  const at = (name: K, time = now()): Moving => {
    const play = playing.get(name);
    return play === undefined
      ? { ...STILL, position: values[name] }
      : play.motion(Math.max(0, time - play.startedAt) / 1000);
  };
  const cancelFrame = () => {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
  };
  const finish = () => {
    cancelFrame();
    const run = settled;
    settled = undefined;
    run?.();
  };
  const step = () => {
    const time = now();
    for (const [name, { rest, tolerance }] of playing) {
      const { position, velocity } = at(name, time);
      const isThere =
        Math.abs(position - rest) < tolerance &&
        Math.abs(velocity) < tolerance * 50;
      values[name] = isThere ? rest : position;
      if (isThere) playing.delete(name);
    }
    write(values);
    frame = undefined;
    if (playing.size > 0) frame = window.requestAnimationFrame(step);
    else finish();
  };

  return {
    at,
    isMoving: () => playing.size > 0,
    set: (next) => {
      for (const [name, value] of Object.entries(next) as [K, number][]) {
        playing.delete(name);
        values[name] = value;
      }
      if (playing.size === 0) {
        cancelFrame();
        settled = undefined;
      }
      write(values);
    },
    play: (plays, onSettle) => {
      const startedAt = now();
      settled = onSettle;
      const isReduced = prefersReducedMotion(window);
      for (const [name, play] of Object.entries(plays) as [K, Play][]) {
        const from = at(name, startedAt);
        values[name] = isReduced ? play.rest : from.position;
        if (isReduced) playing.delete(name);
        else
          playing.set(name, {
            motion: play.motion(from),
            rest: play.rest,
            startedAt,
            tolerance: play.tolerance ?? 0.1,
          });
      }
      if (playing.size > 0) {
        frame ??= window.requestAnimationFrame(step);
        return;
      }
      write(values);
      finish();
    },
    stop: () => {
      const time = now();
      for (const name of playing.keys()) values[name] = at(name, time).position;
      playing.clear();
      cancelFrame();
      settled = undefined;
    },
  };
};
