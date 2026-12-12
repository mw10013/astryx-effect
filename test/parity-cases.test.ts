import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { CASES, joinCases, mergeKinds } from "#parity/cases.ts";
import { decodeCases, decodeState } from "#parity/wire.ts";

describe("parity cases", () => {
  it("has a unique id per case", () => {
    const ids = CASES.map((item) => item.id);
    assert.strictEqual(new Set(ids).size, ids.length);
  });

  it("loads both pages' renderers, one folder per kind", async () => {
    await import("#parity/effect.ts");
    await import("#parity/astryx.ts");
  });

  it("merges kind tables from different folders", () => {
    assert.deepStrictEqual(
      mergeKinds<Record<string, number>>({
        "./components/A/effect.ts": { A: 1 },
        "./components/B/effect.ts": { B: 2 },
        "./components/C/effect.ts": undefined,
      }),
      { A: 1, B: 2 },
    );
  });

  it("throws on a kind two folders register", () => {
    assert.throws(
      () =>
        mergeKinds<Record<string, number>>({
          "./components/A/effect.ts": { Button: 1 },
          "./components/B/effect.ts": { Button: 2 },
        }),
      /parity kind "Button" is registered by both components\/A and components\/B/u,
    );
  });

  it("throws on a case id two folders use", () => {
    const [item] = CASES;
    assert.isDefined(item);
    assert.throws(
      () =>
        joinCases({
          "./components/A/cases.ts": [item],
          "./components/B/cases.ts": [item],
        }),
      /parity case id ".*" is used by both components\/A and components\/B/u,
    );
  });
});

it.effect(
  "rejects missing, empty or malformed parity manifests and invalid interactions",
  () =>
    Effect.gen(function* () {
      for (const raw of [undefined, "[]", "[{}]", "invalid"]) {
        assert.strictEqual(
          (yield* Effect.flip(decodeCases(raw)))._tag,
          "SchemaError",
        );
      }
      assert.strictEqual(
        (yield* Effect.flip(decodeState('{"pointer":{"x":1}}')))._tag,
        "SchemaError",
      );
      const state = { pseudo: "hover", target: "Help" } as const;
      assert.deepStrictEqual(yield* decodeState(JSON.stringify(state)), state);
    }),
);
