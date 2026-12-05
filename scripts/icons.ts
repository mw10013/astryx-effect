#!/usr/bin/env vpx
/**
 * Writes `src/fallbackIcons.ts` and `src/neutralIcons.ts` from Astryx: its
 * built-in fallback glyphs and the neutral theme's `neutralIconRegistry`,
 * each drawn by React and read back with `svg`. Rerun it after an Astryx
 * upgrade; `test/icons.test.ts` fails until the files match.
 *
 *   vp run icons
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";

import { iconTableModule, iconTables } from "./lib/icon-tables.ts";

const SRC = path.join(import.meta.dirname, "..", "src");

class FormatError extends Schema.TaggedError<FormatError>()("FormatError", {
  message: Schema.String,
}) {}

const run = Effect.fn("Icons.run")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const files = iconTables().map((table) => ({
    file: path.join(SRC, table.file),
    source: iconTableModule(table),
    count: Object.keys(table.glyphs).length,
  }));
  for (const { file, source } of files) yield* fs.writeFileString(file, source);
  const code = yield* spawner.exitCode(
    ChildProcess.make("vp", ["fmt", ...files.map(({ file }) => file)], {
      stdout: "inherit",
      stderr: "inherit",
    }),
  );
  if (code !== 0) {
    return yield* new FormatError({
      message: `vp fmt exited with code ${String(code)}`,
    });
  }
  for (const { count, file } of files) {
    yield* Console.log(
      `${path.relative(process.cwd(), file)}: ${String(count)} glyphs`,
    );
  }
});

Command.make("icons", {}, () => run()).pipe(
  Command.withDescription(
    "Generate the fallback and neutral theme icon tables from Astryx",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(["FormatError", "PlatformError"], (error) =>
    Console.error(error.message).pipe(
      Effect.andThen(
        Effect.sync(() => {
          process.exitCode = 1;
        }),
      ),
    ),
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
