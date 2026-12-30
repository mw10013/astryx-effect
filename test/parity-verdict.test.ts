import { assert, describe, it } from "@effect/vitest";

import type { Difference } from "#scripts/lib/parity-facts/compare.ts";
import {
  type Declared,
  describeFailure,
  judge,
  Outcome,
} from "#scripts/lib/parity-verdict.ts";

const difference = (color: string): Difference => ({
  thing: 'text "Save"',
  change: "color",
  values: `#000000 in Astryx, ${color} in the port`,
  where: "at 4,4",
  area: [],
});
const RED = difference("#ff0000");
const KEY = 'text "Save": color, #000000 in Astryx, #ff0000 in the port';

const compared = (over: Partial<Parameters<typeof Outcome.Compared>[0]> = {}) =>
  Outcome.Compared({
    compared: 3,
    drawn: { astryx: 3, effect: 3 },
    differences: [],
    patchPixels: 0,
    pageErrors: [],
    unread: [],
    ...over,
  });

const messages = (
  item: Partial<Declared>,
  neutral: Outcome,
  marker: Outcome = neutral,
) =>
  judge({
    item: { expectedDiff: null, ...item },
    platform: "darwin",
    neutral,
    marker,
  }).failures.map(describeFailure);

describe("judge", () => {
  it("passes a case whose declared key covers its difference", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        compared({ differences: [RED] }),
      ),
      [],
    );
  });

  it("fails the same thing and change in another color", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        compared({ differences: [difference("#00ff00")] }),
      ),
      [
        'text "Save": color, #000000 in Astryx, #00ff00 in the port, at 4,4',
        `declared, but it no longer occurs: ${KEY}`,
      ],
    );
  });

  it("fails a second difference with a key listed once", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        compared({ differences: [RED, RED] }),
      ),
      [`${KEY}, at 4,4`],
    );
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY, KEY] as const } },
        compared({ differences: [RED, RED] }),
      ),
      [],
    );
  });

  it("fails another difference beside the declared one", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        compared({ differences: [RED, difference("#00ff00")] }),
      ),
      ['text "Save": color, #000000 in Astryx, #00ff00 in the port, at 4,4'],
    );
  });

  it("lists once a difference that both icon sets show", () => {
    assert.deepStrictEqual(messages({}, compared({ differences: [RED] })), [
      `${KEY}, at 4,4`,
    ]);
  });

  it("uses a declared key that either icon set shows", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        compared(),
        compared({ differences: [RED] }),
      ),
      [],
    );
  });

  it("fails a patch over the declared pixels", () => {
    const item = {
      expectedDiff: {
        reason: "kept",
        differences: [KEY] as const,
        maxPatchPixels: 100,
      },
    };
    const patch = (patchPixels: number) =>
      compared({ differences: [RED], patchPixels });
    assert.deepStrictEqual(messages(item, patch(100)), []);
    assert.deepStrictEqual(messages(item, patch(101)), [
      "the patch grew: 101 pixels, over the declared 100",
    ]);
  });

  it("covers nothing, and can't be gone, on another system", () => {
    const item = {
      expectedDiff: {
        reason: "kept",
        differences: [KEY] as const,
        on: "linux" as const,
      },
    };
    assert.deepStrictEqual(messages(item, compared({ differences: [RED] })), [
      `${KEY}, at 4,4`,
    ]);
    assert.deepStrictEqual(messages(item, compared()), []);
  });

  it("reads only the running system's list", () => {
    const other = 'text "Save": color, #000000 in Astryx, #00ff00 in the port';
    const item = {
      expectedDiff: {
        reason: "kept",
        differences: { darwin: [KEY], linux: [other] } as const,
      },
    };
    assert.deepStrictEqual(
      messages(item, compared({ differences: [RED] })),
      [],
    );
    assert.deepStrictEqual(
      messages(item, compared({ differences: [difference("#00ff00")] })),
      [`${other}, at 4,4`, `declared, but it no longer occurs: ${KEY}`],
    );
    assert.deepStrictEqual(messages(item, compared()), [
      `declared, but it no longer occurs: ${KEY}`,
    ]);
  });

  it("fails a case that draws nothing when a side draws", () => {
    assert.deepStrictEqual(
      messages(
        { drawsNothing: true },
        compared({ compared: 1, drawn: { astryx: 0, effect: 1 } }),
      ),
      ["effect draws 1 thing in a case that draws nothing"],
    );
  });

  it("fails a case that compared nothing, unless it draws nothing", () => {
    const empty = compared({ compared: 0, drawn: { astryx: 0, effect: 0 } });
    assert.deepStrictEqual(messages({}, empty), ["compared nothing"]);
    assert.deepStrictEqual(messages({ drawsNothing: true }, empty), []);
  });

  it("never covers a page that wasn't reached, erred or wasn't read", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        Outcome.NotReached({ side: "effect", step: "quiet", cause: "x" }),
        compared({
          differences: [RED],
          pageErrors: [{ side: "astryx", message: "boom" }],
          unread: [{ side: "effect", what: "lab(1 2 3)" }],
        }),
      ),
      [
        "effect never reached its state: quiet",
        "astryx: page error: boom",
        "effect: could not read the color lab(1 2 3)",
      ],
    );
  });

  it("never covers a case the check broke on", () => {
    assert.deepStrictEqual(
      messages(
        { expectedDiff: { reason: "kept", differences: [KEY] as const } },
        Outcome.CheckBroke({ cause: "boom" }),
      ),
      ["the check broke: boom"],
    );
  });

  it("says which failures only the marker set shows", () => {
    const neutral = Outcome.CheckBroke({ cause: "boom" });
    const marker = Outcome.NotReached({
      side: "effect",
      step: "load",
      cause: "x",
    });
    const item = { expectedDiff: null };
    const { failures, markerOnly } = judge({
      item,
      platform: "darwin",
      neutral,
      marker,
    });
    assert.deepStrictEqual(
      failures.map((failure) => markerOnly.has(failure)),
      [false, true],
    );
    assert.strictEqual(
      judge({ item, platform: "darwin", neutral, marker: neutral }).markerOnly
        .size,
      0,
    );
  });

  it("calls no entry gone when an icon set wasn't compared", () => {
    const item = {
      expectedDiff: { reason: "kept", differences: [KEY] as const },
    };
    for (const outcome of [
      Outcome.NotReached({ side: "effect", step: "load", cause: "x" }),
      Outcome.CheckBroke({ cause: "x" }),
    ]) {
      assert.strictEqual(messages(item, outcome, compared()).length, 1);
      assert.strictEqual(messages(item, compared(), outcome).length, 1);
    }
  });
});
