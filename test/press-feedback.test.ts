import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("press-feedback");

it("paints a held finger's press on the surface it lands on, then fades it", async () => {
  const page = await newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 800 },
  });
  await page.goto("/");
  const touch = await touchOf(page);
  const pressed = page.locator("[data-astryx-press]");
  const paint = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) =>
        [node, ...node.querySelectorAll("[aria-hidden]")]
          .flatMap((element) => [
            getComputedStyle(element),
            getComputedStyle(element, "::after"),
          ])
          .map((style) => style.backgroundColor + style.backgroundImage)
          .join(","),
      );
  for (const [surface, target] of [
    [".astryx-link", "text=Terms"],
    [".astryx-token", "text=Design"],
    ["[data-astryx-token-remove]", "[data-astryx-token-remove]"],
    [".astryx-item", "text=Ada"],
    [".astryx-button", "text=Call"],
    [".astryx-clickable-card", "text=Plan"],
    [".astryx-selectable-card", "text=Free"],
    [".astryx-tab", "text=First"],
    [".astryx-collapsible-trigger", "text=Details"],
    [".astryx-side-nav-item", "text=Inbox"],
  ] as const) {
    const rest = await paint(surface);
    const at = await page
      .locator(target)
      .last()
      .evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
      });
    await touch.down(at);
    await page
      .locator(`${surface}[data-astryx-press="on"]`)
      .waitFor({ timeout: 3000 });
    assert.strictEqual(await pressed.count(), 1, surface);
    await page.waitForTimeout(300);
    assert.notStrictEqual(await paint(surface), rest, surface);
    await touch.move(at, [at[0], at[1] + 14], { steps: 2 });
    await touch.up();
    await pressed.waitFor({ state: "detached", timeout: 3000 });
  }
}, 30_000);

it("keeps the row at rest under another button inside it", async () => {
  const page = await newPage({ hasTouch: true, isMobile: true });
  await page.goto("/");
  const touch = await touchOf(page);
  await touch.down(
    await page.getByRole("button", { name: "Mute" }).evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
    }),
  );
  await page.waitForTimeout(250);
  assert.strictEqual(await page.locator("[data-astryx-press]").count(), 0);
  await touch.up();
}, 30_000);

it("leaves a mouse's press to the browser", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.locator(".astryx-item").first().hover();
  await page.mouse.down();
  await page.waitForTimeout(200);
  assert.strictEqual(await page.locator("[data-astryx-press]").count(), 0);
}, 30_000);
