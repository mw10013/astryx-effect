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
  const tap = async (name: string) =>
    touch.tap(
      await page.getByRole("switch", { name }).evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
      }),
    );
  const checked = () => button.getAttribute("aria-checked");
  await touch.down([x, y]);
  await touch.move([x, y], [x + 14, y]);
  assert.isAbove(
    await thumb.evaluate((node) => Number(getComputedStyle(node).scale)),
    1,
  );
  const fade = () =>
    button.evaluate((node) => node.style.getPropertyValue("--switch-fade"));
  assert.equal(await fade(), "0");
  await touch.move([x + 14, y], [x + 40, y]);
  assert.equal(await fade(), "1");
  await touch.up();
  assert.equal(await checked(), "true");
  await touch.down([x, y]);
  await touch.move([x, y], [x - 40, y]);
  await touch.move([x - 40, y], [x + 5, y]);
  assert.equal(await fade(), "1");
  await touch.up();
  assert.equal(await checked(), "true");
  await touch.down([x, y]);
  await touch.move([x, y], [x - 40, y]);
  await touch.move([x - 40, y], [x, y]);
  assert.equal(await fade(), "0");
  await touch.up();
  assert.equal(await checked(), "false");
  await touch.tap([x, y]);
  assert.equal(await checked(), "true");
  await touch.tap([x + 20, y + 20]);
  assert.equal(await checked(), "false");
  await touch.tap([x, y + 23]);
  assert.equal(await checked(), "false");
  await tap("Locked");
  assert.equal(await checked(), "false");
  await tap("Saving");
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

it("keeps the row's size and gives each tap to the nearer switch", async () => {
  const sizes = [];
  for (const hasTouch of [false, true]) {
    const page = await newPage({
      hasTouch,
      viewport: { width: 390, height: 600 },
    });
    await page.goto("/?switch-pair");
    const first = page.getByRole("switch", { name: "First" });
    const second = page.getByRole("switch", { name: "Second" });
    sizes.push(
      await page.getByText("First", { exact: true }).evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, width, height };
      }),
    );
    if (!hasTouch) continue;
    const touch = await touchOf(page);
    const [x, bottom, top] = [
      ...(await first.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return [rect.x + rect.width / 2, rect.bottom] as const;
      })),
      await second.evaluate((node) => node.getBoundingClientRect().top),
    ];
    const states = async () => [
      await first.getAttribute("aria-checked"),
      await second.getAttribute("aria-checked"),
    ];
    const late = await first.evaluateHandle((node) => {
      const seen = { prevented: false };
      node.addEventListener("touchend", (event) => {
        seen.prevented = event.defaultPrevented;
      });
      return seen;
    });
    await touch.drag([x, bottom - 10], [x + 40, bottom - 10]);
    assert.deepEqual(await states(), ["true", "false"]);
    assert.isTrue(await late.evaluate((seen) => seen.prevented));
    await touch.tap([x, bottom - 10]);
    assert.deepEqual(await states(), ["false", "false"]);
    await touch.tap([x, bottom + 2]);
    assert.deepEqual(await states(), ["true", "false"]);
    await touch.tap([x, top - 2]);
    assert.deepEqual(await states(), ["true", "true"]);
    await touch.tap([x, bottom - 1]);
    assert.deepEqual(await states(), ["false", "true"]);
    await touch.drag([x, bottom - 1], [x + 40, bottom - 1]);
    assert.deepEqual(await states(), ["false", "true"]);
  }
  assert.deepEqual(sizes[1], sizes[0]);
}, 30_000);
