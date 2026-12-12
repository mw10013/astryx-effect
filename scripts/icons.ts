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

import { formatFiles, reportFailure } from "./lib/cli.ts";
import { iconTableModule, iconTables } from "./lib/icon-tables.ts";

const SRC = path.join(import.meta.dirname, "..", "src");

const run = Effect.fn("Icons.run")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const files = iconTables().map((table) => ({
    file: path.join(SRC, table.file),
    source: iconTableModule(table),
    count: Object.keys(table.glyphs).length,
  }));
  for (const { file, source } of files) yield* fs.writeFileString(file, source);
  yield* formatFiles(files.map(({ file }) => file));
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
  Effect.catchTag(["FormatError", "PlatformError"], reportFailure),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
