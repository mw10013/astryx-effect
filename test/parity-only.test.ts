import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { selectOnly } from "#scripts/lib/parity-scope.ts";

const CASES = [
  { id: "skeleton-radius-none", folders: ["Skeleton"] },
  { id: "skeleton-sizes", folders: ["Skeleton"] },
  { id: "form-layout-vertical", folders: ["FormLayout", "TextInput"] },
  { id: "multiselector-badges", folders: ["MultiSelector", "Badge"] },
];

const ids = (only: string) =>
  selectOnly(only, CASES).pipe(
    Effect.map((cases) => cases.map(({ id }) => id)),
  );

describe("vp run parity --only", () => {
  it.effect("matches a case id prefix in any case", () =>
    Effect.gen(function* () {
      const expected = ["skeleton-radius-none", "skeleton-sizes"];
      assert.deepStrictEqual(yield* ids("skeleton"), expected);
      assert.deepStrictEqual(yield* ids("Skeleton"), expected);
      assert.deepStrictEqual(yield* ids("SKELETON-SIZES"), ["skeleton-sizes"]);
      assert.deepStrictEqual(yield* ids("MultiSelector"), [
        "multiselector-badges",
      ]);
    }),
  );

  it.effect("matches a component's own folder in any case", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* ids("FormLayout"), [
        "form-layout-vertical",
      ]);
      assert.deepStrictEqual(yield* ids("formlayout"), [
        "form-layout-vertical",
      ]);
      // A folder a case only draws is not its component.
      const error = yield* Effect.flip(ids("TextInput"));
      assert.strictEqual(error._tag, "NoCaseMatchesError");
    }),
  );

  it.effect("draws the cases of every name in a list, each once", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* ids("MultiSelector,skeleton,skeleton-sizes"),
        ["skeleton-radius-none", "skeleton-sizes", "multiselector-badges"],
      );
    }),
  );

  it.effect("fails naming the name in a list that matches nothing", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(ids("Skeleton,FormLayot"));
      assert.include(error.message, "--only FormLayot matches no parity case");
    }),
  );

  it.effect("fails naming the components when nothing matches", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(ids("Skeletn"));
      assert.strictEqual(error._tag, "NoCaseMatchesError");
      assert.include(error.message, "--only Skeletn matches no parity case");
      assert.include(error.message, "FormLayout, MultiSelector, Skeleton.");
    }),
  );
});
