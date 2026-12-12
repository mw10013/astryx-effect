import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { vi } from "vite-plus/test";

import { CopyCode } from "#astryx-effect/CodeBlock.ts";

it.effect.each(["copied", "failed"] as const)(
  "shows %s for two seconds before returning to idle",
  (status) =>
    Effect.gen(function* () {
      const writeText = vi.fn((_code: string) =>
        status === "copied"
          ? Promise.resolve()
          : Promise.reject(new Error("denied")),
      );
      yield* Effect.acquireRelease(
        Effect.sync(() =>
          vi.stubGlobal("navigator", { clipboard: { writeText } }),
        ),
        () =>
          Effect.sync(() => {
            vi.unstubAllGlobals();
          }),
      );
      assert.strictEqual(CopyCode.mode, "switch");
      const run = CopyCode.make({ code: "sample" });
      const seen: string[] = [];
      const fiber = yield* Effect.forkChild(
        Stream.runForEach(run.stream, (value) =>
          Effect.sync(() => {
            seen.push(value);
          }),
        ),
      );
      yield* TestClock.adjust("1999 millis");
      assert.deepStrictEqual(seen, [status]);
      assert.deepStrictEqual(writeText.mock.calls, [["sample"]]);
      yield* TestClock.adjust("1 millis");
      yield* Fiber.join(fiber);
      assert.deepStrictEqual(seen, [status, "idle"]);
    }),
);
