import { assert, describe, it } from "@effect/vitest";

import {
  confirmedRest,
  confirmThreshold,
  isClaimed,
  resolveSnapPoint,
  type Sample,
  swipeRelease,
  velocityAt,
  withSample,
} from "./gestureMath.ts";

describe("isClaimed", () => {
  it("waits for the distance, then goes by the longer axis", () => {
    assert.isUndefined(isClaimed({ x: 9, y: 9 }, "x", 10));
    assert.isTrue(isClaimed({ x: -10, y: 4 }, "x", 10));
    assert.isFalse(isClaimed({ x: 4, y: 10 }, "x", 10));
    assert.isTrue(isClaimed({ x: 4, y: 10 }, "y", 10));
    assert.isTrue(isClaimed({ x: 4, y: 10 }, "both", 10));
    assert.isTrue(isClaimed({ x: 10, y: 10 }, "x", 10));
    assert.isFalse(isClaimed({ x: 10, y: 10 }, "y", 10));
  });
});

const samplesOf = (...points: readonly (readonly [number, number])[]) =>
  points.reduce<readonly Sample[]>(
    (samples, [timeMs, x]) => withSample(samples, { timeMs, x, y: 0 }),
    [],
  );

describe("velocityAt", () => {
  it("weighs the newest interval a fifth, and the one before the rest", () => {
    const samples = samplesOf([0, 0], [10, 10], [20, 30]);
    assert.closeTo(velocityAt(samples, 20).x, 1200, 1e-6);
  });

  it("is 0 after the pointer held still, or moved once", () => {
    const samples = samplesOf([0, 0], [10, 10], [20, 30], [55, 30]);
    assert.strictEqual(velocityAt(samples, 61).x, 0);
    assert.isAbove(velocityAt(samples, 59).x, 0);
    assert.strictEqual(velocityAt(samplesOf([0, 0], [10, 10]), 10).x, 0);
  });

  it("takes the last of two samples at one time, and none out of order", () => {
    const samples = samplesOf([0, 0], [10, 10], [20, 15], [20, 30], [12, 90]);
    assert.closeTo(velocityAt(samples, 20).x, 1200, 1e-6);
  });
});

describe("resolveSnapPoint", () => {
  const snapPoints = [0, -300, -100];
  const land = (
    position: number,
    velocity: number,
    rest: Partial<Parameters<typeof resolveSnapPoint>[0]> = {},
  ) => resolveSnapPoint({ snapPoints, position, velocity, start: 0, ...rest });

  it("lands on the nearest point", () => {
    assert.strictEqual(land(-40, 0), 0);
    assert.strictEqual(land(-60, -200), 2);
    assert.strictEqual(land(-210, 0), 1);
  });

  it("sends a flick at least to the next point", () => {
    assert.strictEqual(land(-10, -1100), 2);
    assert.strictEqual(land(-110, -1100), 1);
    assert.strictEqual(land(-310, -1100), 1);
  });

  it("returns to the start when let go on the way back", () => {
    assert.strictEqual(land(-250, 60), 0);
  });

  it("passes no more points than maxSteps, in either direction", () => {
    assert.strictEqual(land(-290, 0, { fromIndex: 0, maxSteps: 1 }), 2);
    const back = { start: -300, fromIndex: 1, maxSteps: 1 };
    assert.strictEqual(land(-5, 0, back), 2);
  });
});

describe("swipeRelease", () => {
  const sizes = { open: 150, row: 400 };
  const letGo = (
    travel: number,
    velocity = 0,
    rest: Partial<Parameters<typeof swipeRelease>[0]> = {},
  ) =>
    swipeRelease({
      travel,
      velocity,
      open: sizes.open,
      isConfirmed: false,
      wasConfirmed: false,
      behavior: "reveal",
      ...rest,
    });

  it("opens from half way, or with a push", () => {
    assert.strictEqual(letGo(74), "close");
    assert.strictEqual(letGo(75), "open");
    assert.strictEqual(letGo(20, 48), "open");
    assert.strictEqual(letGo(140, -48), "close");
  });

  it("performs a confirmed swipe, and closes one that was taken back", () => {
    const confirmed = { isConfirmed: true, wasConfirmed: true };
    assert.strictEqual(letGo(340, -900, confirmed), "perform");
    assert.strictEqual(letGo(140, 0, { wasConfirmed: true }), "close");
  });

  it("never rests open when the swipe commits", () => {
    assert.strictEqual(letGo(140, 900, { behavior: "commit" }), "close");
  });

  it("confirms well past the open actions, before the row's far edge", () => {
    assert.strictEqual(confirmedRest(sizes), 371);
    assert.closeTo(confirmThreshold(sizes), 302.49, 0.01);
  });
});
