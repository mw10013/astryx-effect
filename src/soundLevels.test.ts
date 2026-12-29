import { assert, it } from "@effect/vitest";

import { isLoud, SILENCE, soundMeter } from "./soundLevels.ts";

it("measures a voice over the noise the room had at first", () => {
  let voice = 0;
  const meter = soundMeter(() =>
    Array.from({ length: 128 }, (_, bin) => 51 + (bin < 3 ? voice : 0)),
  );
  for (let read = 0; read < 60; read += 1)
    assert.deepStrictEqual(meter(), SILENCE);
  assert.deepStrictEqual(meter(), SILENCE);
  voice = 102;
  const { volume, bands } = meter();
  assert.closeTo(bands[0] ?? 0, 0.38, 0.001);
  assert.deepStrictEqual(bands.slice(1), [0, 0, 0, 0]);
  assert.closeTo(volume, (0.38 * 3) / 128, 0.001);
});

it("takes a voice for loud once it was so for a while", () => {
  const volumes = (count: number, volume: number) =>
    Array.from({ length: count }, () => volume);
  assert.isFalse(isLoud(volumes(9, 0.9)));
  assert.isTrue(isLoud(volumes(10, 0.2)));
  assert.isFalse(isLoud([...volumes(20, 0), ...volumes(10, 0.4)]));
  assert.isTrue(isLoud([...volumes(20, 0), ...volumes(10, 0.5)]));
});
