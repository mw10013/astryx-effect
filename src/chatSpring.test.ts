import { assert, describe, it } from "@effect/vitest";

import { CHAT_SPRING, type SpringState, springStep } from "./chatSpring.ts";

const run = (target: number, elapsed: number) => {
  const path: number[] = [];
  let state: SpringState = { position: 0, pixelsPerFrame: 0 };
  while (state.position !== target && path.length < 1000) {
    state = springStep(state, target, elapsed, CHAT_SPRING);
    path.push(state.position);
  }
  return path;
};

describe("springStep", () => {
  it("speeds up, slows down and lands on the target", () => {
    const path = run(1000, 1000 / 60);
    const steps = path.map((position, at) => position - (path[at - 1] ?? 0));
    const fastest = steps.indexOf(Math.max(...steps));
    assert.isAbove(fastest, 0);
    assert.isBelow(steps.at(-1) ?? Infinity, 5);
    assert.strictEqual(path.at(-1), 1000);
    assert.isBelow(path.length, 120);
  });

  it("only moves toward the target, at any frame length", () => {
    for (const elapsed of [4, 8, 33, 100, 5000]) {
      const path = run(400, elapsed);
      assert.strictEqual(path.at(-1), 400);
      assert.isTrue(
        path.every((position, at) => position > (path[at - 1] ?? 0)),
      );
    }
  });

  it("follows a target that moves on", () => {
    let state: SpringState = { position: 0, pixelsPerFrame: 0 };
    for (let target = 10; target <= 300; target += 10)
      state = springStep(state, target, 1000 / 60, CHAT_SPRING);
    assert.isAbove(state.position, 150);
    assert.isBelow(state.position, 300);
  });

  it("is at a target the content shrank to", () => {
    assert.deepStrictEqual(
      springStep({ position: 90, pixelsPerFrame: 12 }, 40, 16, CHAT_SPRING),
      { position: 40, pixelsPerFrame: 0 },
    );
  });
});
