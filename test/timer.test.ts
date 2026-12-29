import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("timer");

it("advances elapsed text and the time attribute together", async () => {
  const page = await newPage();
  await page.clock.install();
  await page.goto("/");
  await page.locator('time[datetime="PT0S"]').first().waitFor();
  await page.clock.runFor(2200);
  await page.locator('time[datetime="PT2S"]').first().waitFor();
  assert.deepEqual(await page.locator("time").allTextContents(), [
    "2s",
    "0:02",
  ]);
}, 60_000);
