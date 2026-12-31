import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("touch-presentation");

it("lifts and fades a touch drag, leaving activation to the switch", async () => {
  const page = await newPage({
    hasTouch: true,
    viewport: { width: 390, height: 600 },
  });
  await page.goto("/?switch");
  const button = page.getByRole("switch", { name: "Sound" });
  const thumb = button.locator(".astryx-switch-thumb");
  const [x, y] = await button.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
  });
  const touch = await touchOf(page);
  const checked = () => button.getAttribute("aria-checked");
  await touch.down([x, y]);
  await touch.move([x, y], [x + 14, y]);
  assert.isAbove(
    await thumb.evaluate((node) => Number(getComputedStyle(node).scale)),
    1,
  );
  const fade = await button.evaluate((node) =>
    Number(getComputedStyle(node, "::after").opacity),
  );
  assert.isAbove(fade, 0);
  assert.isBelow(fade, 1);
  await touch.move([x + 14, y], [x + 40, y]);
  await touch.up();
  assert.equal(await checked(), "true");
  await touch.down([x, y]);
  await touch.move([x, y], [x - 40, y]);
  await touch.move([x - 40, y], [x + 5, y]);
  await touch.up();
  assert.equal(await checked(), "true");
  await touch.tap([x + 20, y + 20]);
  assert.equal(await checked(), "false");
  await touch.tap([x, y + 23]);
  assert.equal(await checked(), "false");
  await page.getByRole("switch", { name: "Locked" }).tap();
  assert.equal(await checked(), "false");
  await page.getByRole("switch", { name: "Saving" }).tap();
  assert.equal(await checked(), "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.body.style.paddingBlock = "200px 1000px";
  });
  const [right, top] = await button.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
  });
  const thumbX = () => thumb.evaluate((node) => node.getBoundingClientRect().x);
  const start = await thumbX();
  await touch.down([right, top]);
  await touch.move([right, top], [right + 14, top]);
  assert.equal(
    await thumb.evaluate((node) => getComputedStyle(node).scale),
    "none",
  );
  assert.isAbove(await thumbX(), start);
  await touch.cancel();
  assert.equal(await checked(), "true");
  await touch.drag([right, top], [right, top - 140]);
  assert.isAbove(await page.evaluate(() => scrollY), 0);
  assert.equal(await checked(), "true");
}, 30_000);
