import { assert, it } from "@effect/vitest";

import { timeOptions } from "./timeOptions.ts";

it("covers one day in preset intervals using the field clock", () => {
  for (const interval of [5, 10, 15, 30, 60] as const) {
    const slots = timeOptions(interval, { hourCycle: "h23", seconds: true });
    assert.strictEqual(slots.length, 1440 / interval);
    assert.strictEqual(slots[0]?.label, "00:00:00");
    assert.strictEqual(
      slots.at(-1)?.value,
      `23:${String(60 - interval).padStart(2, "0")}`,
    );
  }
});
