import { assert, describe, it } from "@effect/vitest";

import {
  coastMotion,
  coastRest,
  RELEASE_SPRING,
  springMotion,
} from "./motion.ts";

const STILL = { position: 0, velocity: 0 };
const times = Array.from({ length: 200 }, (_, at) => at / 100);

describe("springMotion", () => {
  it("starts with the position and velocity it is given", () => {
    for (const dampingRatio of [1, 0.6]) {
      const motion = springMotion(
        { response: 0.5, dampingRatio },
        { position: 40, velocity: -300 },
        100,
      );
      assert.closeTo(motion(0).position, 40, 1e-9);
      assert.closeTo(motion(0).velocity, -300, 1e-9);
      assert.closeTo(
        (motion(0.2001).position - motion(0.1999).position) / 0.0002,
        motion(0.2).velocity,
        0.01,
      );
    }
  });

  it("does not pass its end at a damping ratio of 1, and does below", () => {
    const peak = (dampingRatio: number) => {
      const motion = springMotion({ response: 0.5, dampingRatio }, STILL, 100);
      return Math.max(...times.map((time) => motion(time).position));
    };
    assert.isAtMost(peak(1), 100);
    assert.isAbove(peak(0.5), 105);
  });

  it("comes to rest", () => {
    const { position, velocity } = springMotion(RELEASE_SPRING, STILL, 100)(2);
    assert.closeTo(position, 100, 0.01);
    assert.closeTo(velocity, 0, 0.01);
  });
});

describe("coastMotion", () => {
  const from = { position: 10, velocity: 1000 };

  it("slows down to where coastRest says", () => {
    assert.closeTo(coastRest(from), 10 + 1000 / 2.002, 0.01);
    assert.closeTo(coastMotion(from)(8).position, coastRest(from), 0.01);
    assert.isBelow(coastMotion(from)(0.5).velocity, 1000);
  });

  it("stops at a bound", () => {
    const bounds = { max: 100 };
    assert.strictEqual(coastRest(from, bounds), 100);
    assert.deepStrictEqual(coastMotion(from, bounds)(1), {
      position: 100,
      velocity: 0,
    });
  });
});
