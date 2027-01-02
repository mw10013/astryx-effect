import path from "node:path";

import { NodeFileSystem } from "@effect/platform-node";
import { assert, beforeAll, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";

import { recordFolders } from "./inputs.ts";

const ROOT = path.join(import.meta.dirname, "..");

const entries = Effect.fn("RepoLayout.entries")(function* (dir: string) {
  const fs = yield* FileSystem.FileSystem;
  return (yield* fs.readDirectory(path.join(ROOT, dir))).toSorted();
});

/** How a test reaches files it doesn't import. */
const READS_FILES =
  /"(?:node:fs|node:fs\/promises|node:child_process|vite|effect\/FileSystem|effect\/process\/ChildProcess|#scripts\/lib\/git\.ts)"|import\.meta\.glob/u;
/** Tests that read only what every key holds or what they write themselves. */
const READS_NOTHING_ELSE = new Set([
  "test/git.test.ts",
  "test/passes.test.ts",
  "test/theme.test.ts",
]);

describe("repo layout", () => {
  beforeAll(() => {
    recordFolders("parity/components", "scripts", "src", "test");
  });

  it.effect("records the files a test reads and doesn't import", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const silent: string[] = [];
      for (const folder of ["src", "test"]) {
        for (const name of yield* entries(folder)) {
          const file = `${folder}/${name}`;
          if (!name.endsWith(".test.ts") || READS_NOTHING_ELSE.has(file))
            continue;
          const source = yield* fs.readFileString(path.join(ROOT, file));
          if (
            READS_FILES.test(source) &&
            !/record(?:Folders|Inputs)\(/u.test(source)
          )
            silent.push(file);
        }
      }
      assert.deepStrictEqual(
        silent,
        [],
        "call recordFolders or recordInputs from test/inputs.ts, or `vp run test` skips the test when those files change",
      );
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  );

  // The pages glob each file on its own and skip a folder's missing one, so a
  // folder without its `astryx.ts` or `effect.ts` would fail no other check.
  it.effect(
    "gives each parity folder its cases.ts, astryx.ts and effect.ts",
    () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        const missing: string[] = [];
        for (const name of yield* entries("parity/components")) {
          for (const file of ["cases.ts", "astryx.ts", "effect.ts"]) {
            const relative = `parity/components/${name}/${file}`;
            if (!(yield* fs.exists(path.join(ROOT, relative)))) {
              missing.push(relative);
            }
          }
        }
        assert.deepStrictEqual(missing, []);
      }).pipe(Effect.provide(NodeFileSystem.layer)),
  );

  it.effect(
    "writes each script as an Effect CLI, effect/cli's Command run by NodeRuntime",
    () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        const notEffect: string[] = [];
        for (const name of yield* entries("scripts")) {
          if (!name.endsWith(".ts")) continue;
          const source = yield* fs.readFileString(
            path.join(ROOT, "scripts", name),
          );
          if (
            !source.includes('from "effect/cli/Command"') ||
            !source.includes("NodeRuntime.runMain(")
          ) {
            notEffect.push(`scripts/${name}`);
          }
        }
        assert.deepStrictEqual(notEffect, []);
      }).pipe(Effect.provide(NodeFileSystem.layer)),
  );
});
