import { NodeServices } from "@effect/platform-node";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { git } from "#scripts/lib/git.ts";

it.effect("reports Git failures even with empty stdout", () =>
  Effect.gen(function* () {
    const error = yield* Effect.flip(
      git(["rev-parse", "--verify", "refs/heads/invalid..ref"]),
    );
    assert.strictEqual(error._tag, "GitError");
    assert.include(error.message, "rev-parse");
  }).pipe(Effect.provide(NodeServices.layer)),
);

it.effect("accepts the difference status only when requested", () =>
  Effect.gen(function* () {
    const args = [
      "diff",
      "--no-index",
      "--no-color",
      "README.md",
      "package.json",
    ];
    assert.strictEqual((yield* Effect.flip(git(args)))._tag, "GitError");
    assert.include(yield* git(args, { allowExitOne: true }), "@@");
  }).pipe(Effect.provide(NodeServices.layer)),
);
