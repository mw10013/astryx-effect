#!/usr/bin/env vpx
/**
 * Runs the tests a change can reach, and says how many it left out. A test file
 * is left out when it passed, here or in another worktree, and every file it
 * came from has the content it had then: the modules it imports, the page it
 * opens and that page's modules, the files it names with `test/inputs.ts`,
 * the config, and what is installed (`lib/passes.ts`).
 *
 * A file that failed has no pass, so it runs until it passes. `--all` runs
 * every test, and so does `vp test run`.
 *
 *   vp run test
 *   vp run test --all
 *
 * To run one file whatever has changed, use `vp test run <file>`.
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Clock from "effect/Clock";
import * as Console from "effect/Console";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";

import { reportFailure } from "./lib/cli.ts";
import { localPath, openPasses, type Pass, ROOT } from "./lib/passes.ts";
import { TEST_FILES } from "./lib/test-files.ts";
import { RESULTS, TestResults } from "./lib/test-results.ts";

const Recorded = Schema.Struct({ deps: Schema.Array(Schema.Int) });
/** Vitest's own record of the files each test file came from. */
const decodeDependencies = Schema.decodeEffect(
  Schema.fromJsonString(
    Schema.Struct({
      version: Schema.Literal(2),
      projects: Schema.Record(
        Schema.String,
        Schema.Struct({
          modules: Schema.Array(Schema.String),
          config: Recorded,
          globalSetup: Recorded,
          files: Schema.Record(Schema.String, Recorded),
        }),
      ),
    }),
  ),
);

class NoDependenciesError extends Data.TaggedError("NoDependenciesError")<{
  readonly found: readonly string[];
}> {
  override get message() {
    return `Vitest wrote ${String(this.found.length)} dependencies.json files where one was expected, so no pass was stored: ${this.found.join(", ")}`;
  }
}

const readDependencies = Effect.fn("Test.readDependencies")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const found = yield* fs.glob(
    "node_modules/.vite/vitest/*/dependencies.json",
    {
      root: ROOT,
    },
  );
  const [file] = found;
  if (file === undefined || found.length > 1)
    return yield* new NoDependenciesError({ found });
  const { projects } = yield* decodeDependencies(
    yield* fs.readFileString(path.join(ROOT, file)),
  );
  // Vitest records the files a glob matched, not the folder a new one would join.
  const inputsOf = new Map(
    yield* Effect.forEach(
      new Set(Object.values(projects).flatMap(({ modules }) => modules)),
      (module) =>
        fs.readFileString(path.resolve(ROOT, module)).pipe(
          Effect.orElseSucceed(() => ""),
          Effect.map((source): readonly [string, readonly string[]] => [
            module,
            /\.[jt]s$/u.test(module) && source.includes("import.meta.glob")
              ? [module, path.dirname(module)]
              : [module],
          ]),
        ),
      { concurrency: 32 },
    ),
  );
  return new Map(
    Object.values(projects).flatMap(({ modules, config, globalSetup, files }) =>
      Object.entries(files).map(([name, { deps }]) => {
        const inputs = [...config.deps, ...globalSetup.deps, ...deps]
          .flatMap((index) => inputsOf.get(modules[index] ?? "") ?? [])
          .flatMap((file) => localPath(path.resolve(ROOT, file)) ?? []);
        return [name, [...new Set(inputs)].toSorted()];
      }),
    ),
  );
});

const run = Effect.fn("Test.run")(function* (all: boolean) {
  const fs = yield* FileSystem.FileSystem;
  const started = yield* Clock.currentTimeMillis;
  const passes = yield* openPasses("test", Schema.Int);
  const files = (yield* Effect.forEach(TEST_FILES, (pattern) =>
    fs.glob(pattern, { root: ROOT }),
  ))
    .flat()
    .toSorted();
  const known = yield* Effect.forEach(files, (file) =>
    all ? Effect.succeedNone : passes.find(file),
  );
  const stale = files.filter((_, index) => Option.isNone(known[index]));
  const kept = known.flatMap(Option.toArray);
  const keptTests = kept.reduce((sum, { value }) => sum + value, 0);
  const left =
    kept.length === 0
      ? undefined
      : `${String(kept.length)} of ${String(files.length)} test files, ${String(keptTests)} tests, passed before with the same files, so they did not run. \`vp run test --all\` runs every test.`;
  if (stale.length === 0) {
    yield* Console.log(left);
    return;
  }

  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  yield* fs.remove(RESULTS, { force: true });
  const code = yield* spawner.exitCode(
    ChildProcess.make(
      "vp",
      [
        "test",
        "run",
        ...stale,
        "--reporter=default",
        "--reporter=./scripts/lib/test-results.ts",
      ],
      { cwd: ROOT, stdin: "inherit", stdout: "inherit", stderr: "inherit" },
    ),
  );
  if (left !== undefined) yield* Console.log(left);
  if (code !== 0) process.exitCode = code;

  const { unhandled, passed } = yield* Schema.decodeEffect(TestResults)(
    yield* fs.readFileString(RESULTS),
  );
  // An error outside the tests may belong to a file that passed.
  if (unhandled > 0) return;
  const dependencies = yield* readDependencies();
  const added = new Map<string, Pass<number>>();
  for (const [file, tests] of Object.entries(passed)) {
    const files = dependencies.get(file);
    if (files !== undefined) added.set(file, { files, value: tests });
  }
  yield* passes.save(started, added);
});

Command.make(
  "test",
  {
    all: Flag.Boolean("all").pipe(
      Flag.withDescription(
        "Run every test, not only those whose files changed since they passed",
      ),
      Flag.withDefault(false),
    ),
  },
  ({ all }) => run(all),
).pipe(
  Command.withDescription(
    "Run the tests whose files changed since they passed",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    ["GitError", "NoDependenciesError", "PlatformError", "SchemaError"],
    reportFailure,
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
