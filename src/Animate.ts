/**
 * Astryx's `useAnimator` and `createAnimator`, after Astryx 0.7.35, as a mount:
 * springs an element to where its args say, over its layout place.
 *
 * Change a target in the Model and the element springs there from where it is,
 * keeping its speed. `from` is where a new element starts. Reduced motion jumps.
 *
 * In server-rendered HTML the element is drawn as if it had no mount. Where that
 * is not how it starts, add `.style(animateStartStyle(values))` with the values
 * it starts at, the same ones at every render: the mount writes over them.
 *
 * It writes `translate`, `scale`, `rotate` and `opacity` inline, so a
 * `transform` stays the element's own. A layout does not follow them.
 *
 * `makeAnimator` is the same by hand, for the body of a mount of your own:
 * Astryx's `animate`, `decay` (`coast`), `set`, `get`, `getVelocity`
 * (`velocity`) and `stop`.
 *
 * Left out: `shift`, which is `set` with `get`; `onUpdate` per frame.
 */

import * as Schema from "effect/Schema";
import type * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { gestureStream } from "./gestureStream.ts";
import {
  type Bounds,
  CHANGE_SPRING,
  coastMotion,
  coastRest,
  makeMover,
  type Play,
  prefersReducedMotion,
  type Spring,
  springTo,
} from "./motion.ts";

const values = {
  /** Pixels to the right. */
  x: Schema.optional(Schema.Number),
  /** Pixels down. */
  y: Schema.optional(Schema.Number),
  /** 1 is its own size. */
  scale: Schema.optional(Schema.Number),
  /** Degrees, clockwise. */
  rotate: Schema.optional(Schema.Number),
  opacity: Schema.optional(Schema.Number),
};
const AnimatedValues = Schema.Struct(values);
export type AnimatedValues = typeof AnimatedValues.Type;
type Name = keyof AnimatedValues;

export const AnimateToArgs = Schema.Struct({
  ...values,
  /** Where a new element starts; a value left out starts at its target. */
  from: Schema.optional(AnimatedValues),
  /** A response of 0.55 seconds that does not bounce, by default. */
  spring: Schema.optional(
    Schema.Struct({ response: Schema.Number, dampingRatio: Schema.Number }),
  ),
});
export type AnimateToArgs = typeof AnimateToArgs.Type;

export const AnimateEvent = UiSchema.TaggedEnum({
  /** Every value is at its target. */
  Settled: {},
});
export type AnimateEvent = typeof AnimateEvent.Type;

const REST: Readonly<Record<Name, number>> = {
  x: 0,
  y: 0,
  scale: 1,
  rotate: 0,
  opacity: 1,
};
const NAMES: readonly Name[] = ["x", "y", "scale", "rotate", "opacity"];
const FINE_TOLERANCE = 0.001;
const toleranceOf = (name: Name) =>
  name === "scale" || name === "opacity" ? FINE_TOLERANCE : undefined;

const targetOf = (args: AnimatedValues): Record<Name, number> => ({
  x: args.x ?? REST.x,
  y: args.y ?? REST.y,
  scale: args.scale ?? REST.scale,
  rotate: args.rotate ?? REST.rotate,
  opacity: args.opacity ?? REST.opacity,
});

export interface AnimateOptions {
  readonly spring?: Spring | undefined;
  /** Per second, for each value; what it moves at by default. */
  readonly velocity?: AnimatedValues | undefined;
  readonly onSettle?: (() => void) | undefined;
}

export interface Animator {
  /** Springs these values to a target; the others go on as they were. */
  readonly animate: (target: AnimatedValues, options?: AnimateOptions) => void;
  /** Lets `x` and `y` go on at this speed until friction stops them. */
  readonly coast: (
    velocity: { readonly x?: number; readonly y?: number },
    options?: {
      readonly bounds?: { readonly x?: Bounds; readonly y?: Bounds };
      readonly onSettle?: () => void;
    },
  ) => void;
  /** Puts these values here at once. */
  readonly set: (values: AnimatedValues) => void;
  readonly get: (name: Name) => number;
  /** Per second. */
  readonly velocity: (name: Name) => number;
  /** Ends every motion where it is. */
  readonly stop: () => void;
}

const given = (target: AnimatedValues) =>
  NAMES.flatMap((name) => {
    const value = target[name];
    return value === undefined ? [] : [[name, value] as const];
  });

const styleOf = (at: Record<Name, number>) => ({
  translate: `${String(at.x)}px ${String(at.y)}px`,
  scale: String(at.scale),
  rotate: `${String(at.rotate)}deg`,
  opacity: String(at.opacity),
});

/** The inline style that draws an element at these values with no script. */
export const animateStartStyle = (values: AnimatedValues) =>
  styleOf(targetOf(values));

/** Moves one element, which it leaves where it is when stopped. */
export const makeAnimator = (
  node: HTMLElement,
  start: AnimatedValues = {},
): Animator => {
  const window = node.ownerDocument.defaultView ?? globalThis.window;
  const mover = makeMover(window, targetOf(start), (at) => {
    Object.assign(node.style, styleOf(at));
  });
  return {
    animate: (target, { spring = CHANGE_SPRING, velocity, onSettle } = {}) => {
      const plays: Partial<Record<Name, Play>> = {};
      for (const [name, rest] of given(target))
        plays[name] = springTo(rest, spring, {
          velocity: velocity?.[name],
          tolerance: toleranceOf(name),
        });
      mover.play(plays, onSettle);
    },
    coast: (velocity, { bounds, onSettle } = {}) => {
      const isReduced = prefersReducedMotion(window);
      const plays: Partial<Record<Name, Play>> = {};
      for (const [name, speed] of given(velocity)) {
        if (name !== "x" && name !== "y") continue;
        const from = {
          position: mover.at(name).position,
          velocity: isReduced ? 0 : speed,
        };
        plays[name] = {
          motion: () => coastMotion(from, bounds?.[name]),
          rest: coastRest(from, bounds?.[name]),
        };
      }
      mover.play(plays, onSettle);
    },
    set: (next) => {
      mover.set(Object.fromEntries(given(next)));
    },
    get: (name) => mover.at(name).position,
    velocity: (name) => mover.at(name).velocity,
    stop: mover.stop,
  };
};

const startAnimation = (
  node: HTMLElement,
  initial: AnimateToArgs,
  send: (event: AnimateEvent) => void,
) => {
  const start = { ...targetOf(initial), ...initial.from };
  const animator = makeAnimator(node, start);
  const goTo = (args: AnimateToArgs) => {
    animator.animate(targetOf(args), {
      spring: args.spring,
      onSettle: () => {
        send(AnimateEvent.Settled());
      },
    });
  };
  animator.set(start);
  if (initial.from !== undefined) goTo(initial);
  return { update: goTo, stop: animator.stop };
};

/** Springs its element to these values, and again to new ones. */
export const AnimateTo = Mount.makeStream(
  "Astryx.AnimateTo",
  { args: AnimateToArgs },
  (
    node: HTMLElement,
    args,
    changes: Stream.Stream<AnimateToArgs>,
  ): Stream.Stream<AnimateEvent> =>
    gestureStream(node, args, changes, startAnimation),
);
