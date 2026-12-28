// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The spring that moves a conversation to its end, after Astryx 0.7.35
 * `Chat/useChatStreamScroll.ts`, as one pure step. It never passes its target.
 */

export interface ChatSpring {
  /** How quickly the motion settles. */
  readonly damping: number;
  /** How fast it speeds up. */
  readonly stiffness: number;
  /** A higher mass is slower. */
  readonly mass: number;
}

export const CHAT_SPRING: ChatSpring = {
  damping: 0.7,
  stiffness: 0.05,
  mass: 1.25,
};

export interface SpringState {
  readonly position: number;
  /** Pixels in a sixtieth of a second. */
  readonly velocity: number;
}

const FRAME_MS = 1000 / 60;

/** Where the spring is `elapsed` ms later; at `target` it has settled. */
export const springStep = (
  { position, velocity }: SpringState,
  target: number,
  elapsed: number,
  { damping, stiffness, mass }: ChatSpring,
): SpringState => {
  const left = target - position;
  const next = (damping * velocity + stiffness * left) / mass;
  const moved = position + next * (elapsed / FRAME_MS);
  return left < 0.5 || moved >= target
    ? { position: target, velocity: 0 }
    : { position: moved, velocity: next };
};
