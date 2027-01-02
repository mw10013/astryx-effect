import path from "node:path";

import { NodeServices } from "@effect/platform-node";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";

import { filesOf } from "#scripts/lib/parity-pages.ts";
import { contentKeys, localPath, ROOT } from "#scripts/lib/passes.ts";

const keysAfter = Effect.fnUntraced(function* (
  change: (
    folder: string,
  ) => Effect.Effect<void, unknown, FileSystem.FileSystem>,
) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(path.join(ROOT, ".cache"), { recursive: true });
  const folder = yield* fs.makeTempDirectoryScoped({
    directory: path.join(ROOT, ".cache"),
  });
  yield* fs.writeFileString(path.join(folder, "a.ts"), "one");
  const key = Effect.gen(function* () {
    const keyOf = yield* contentKeys;
    const local = localPath(folder) ?? "";
    return {
      file: yield* keyOf([`${local}/a.ts`]),
      folder: yield* keyOf([local]),
    };
  });
  const before = yield* key;
  yield* change(folder);
  return { before, after: yield* key };
}, Effect.scoped);

const write = (name: string, text: string) => (folder: string) =>
  FileSystem.FileSystem.use((fs) =>
    fs.writeFileString(path.join(folder, name), text),
  );

describe("the key a pass is kept under", () => {
  it.effect("changes with a file's content, not with its time", () =>
    Effect.gen(function* () {
      const edited = yield* keysAfter(write("a.ts", "two"));
      assert.notStrictEqual(edited.after.file, edited.before.file);
      const same = yield* keysAfter(write("a.ts", "one"));
      assert.deepStrictEqual(same.after, same.before);
    }).pipe(Effect.provide(NodeServices.layer)),
  );

  it.effect("changes when a file is deleted or added to a folder", () =>
    Effect.gen(function* () {
      const added = yield* keysAfter(write("b.ts", ""));
      assert.strictEqual(added.after.file, added.before.file);
      assert.notStrictEqual(added.after.folder, added.before.folder);
      const deleted = yield* keysAfter((folder) =>
        FileSystem.FileSystem.use((fs) => fs.remove(path.join(folder, "a.ts"))),
      );
      assert.notStrictEqual(deleted.after.file, deleted.before.file);
    }).pipe(Effect.provide(NodeServices.layer)),
  );
});

it("gives a parity case its own folders' files, not another component's", () => {
  const graph = new Map(
    Object.entries({
      "parity/astryx.html": ["parity/cases.ts"],
      "parity/effect.html": ["parity/cases.ts", "src/icons.ts"],
      "parity/cases.ts": [
        "parity/components/Badge/cases.ts",
        "parity/components/Button/effect.ts",
      ],
      "parity/components/Badge/cases.ts": ["src/Badge.ts"],
      "parity/components/Button/effect.ts": ["src/Button.ts"],
      "src/Button.ts": ["src/press.ts", "node_modules/effect/Effect.ts"],
      "src/press.ts": [],
      "src/Badge.ts": [],
      "src/icons.ts": [],
    }).map(([file, imports]) => [
      path.join(ROOT, file),
      imports.map((other) => path.join(ROOT, other)),
    ]),
  );
  const item = {
    id: "button",
    isModal: false,
    viewport: null,
    expectedDiff: null,
    drawsNothing: false,
    folders: ["Button"],
  };
  assert.deepStrictEqual(filesOf(graph, ["scripts/parity.ts"])(item), [
    "parity/astryx.html",
    "parity/cases.ts",
    "parity/components/Button/effect.ts",
    "parity/effect.html",
    "scripts/parity.ts",
    "src/Button.ts",
    "src/icons.ts",
    "src/press.ts",
  ]);
});
