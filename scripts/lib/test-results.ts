/**
 * What `scripts/test.ts` reads of a Vitest run, and the reporter that writes
 * it. Vitest's JSON report leaves out the errors outside any test, which fail
 * a run whose tests all pass.
 */
import path from "node:path";

import { NodeServices } from "@effect/platform-node";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Schema from "effect/Schema";
import type { Reporter, TestModule } from "vite-plus/test/node";

import { ROOT } from "./passes.ts";

const OUT = path.join(ROOT, ".test-results/test");
export const RESULTS = path.join(OUT, "results.json");

export const TestResults = Schema.fromJsonString(
  Schema.Struct({
    /** How many errors landed outside any test. */
    unhandled: Schema.Int,
    /** Each test file that passed, with how many tests it has. */
    passed: Schema.Record(Schema.String, Schema.Int),
  }),
);

export default class TestResultsReporter implements Reporter {
  onTestRunEnd(
    modules: readonly TestModule[],
    unhandledErrors: readonly unknown[],
  ) {
    return Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const text = yield* Schema.encodeEffect(TestResults)({
        unhandled: unhandledErrors.length,
        passed: Object.fromEntries(
          modules
            .filter((module) => module.state() === "passed")
            .map((module) => [
              path.relative(ROOT, module.moduleId),
              [...module.children.allTests()].length,
            ]),
        ),
      });
      yield* fs.makeDirectory(OUT, { recursive: true });
      yield* fs.writeFileString(RESULTS, text);
    }).pipe(Effect.provide(NodeServices.layer), Effect.runPromise);
  }
}
