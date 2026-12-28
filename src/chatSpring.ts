// Copyright (c) Meta Platforms, Inc. and affiliates.

/** The spring of Astryx 0.7.35 `Chat/useChatStreamScroll.ts`. */

export interface ChatSpring {
  readonly damping: number;
  readonly stiffness: number;
  readonly mass: number;
}

export const CHAT_SPRING: ChatSpring = {
  damping: 0.7,
  stiffness: 0.05,
  mass: 1.25,
};

export interface SpringState {
  readonly position: number;
  readonly pixelsPerFrame: number;
}

const FRAME_MS = 1000 / 60;

export const springStep = (
  { position, pixelsPerFrame }: SpringState,
  target: number,
  elapsedMs: number,
  { damping, stiffness, mass }: ChatSpring,
): SpringState => {
  const left = target - position;
  const next = (damping * pixelsPerFrame + stiffness * left) / mass;
  const moved = position + next * (elapsedMs / FRAME_MS);
  return left < 0.5 || moved >= target
    ? { position: target, pixelsPerFrame: 0 }
    : { position: moved, pixelsPerFrame: next };
};
