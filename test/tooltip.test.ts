import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("tooltip");

describe("Tooltip", () => {
  it("shows its text on hover, describes its trigger while closed, and closes before its dialog", async () => {
    const page = await newPage();
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "Folders" });
    const button = page.getByRole("button", { name: "Jump" });
    const tooltip = page.getByRole("tooltip", { name: "Jump to a folder" });
    await dialog.waitFor();

    const description = page.locator(
      `[id="${(await button.getAttribute("aria-describedby")) ?? ""}"]`,
    );
    assert.strictEqual(await description.textContent(), "Jump to a folder");
    assert.isFalse(await tooltip.isVisible());

    await button.hover();
    await tooltip.waitFor();

    await page.keyboard.press("Escape");
    await tooltip.waitFor({ state: "hidden" });
    await page.waitForTimeout(300);
    assert.isTrue(await dialog.isVisible(), "Escape closed the dialog too");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }, 60_000);
});

it("starts open and can be dismissed", async () => {
  const page = await newPage();
  await page.goto("/?open");
  const tip = page.getByRole("tooltip", { name: "Jump to a folder" });
  await tip.waitFor();
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
}, 45_000);

it("shows the icon toggle's name and the clipped button text", async () => {
  const page = await newPage();
  await page.goto("/");
  for (const name of ["Bold", "Download all attachments"]) {
    await page.getByRole("button", { name }).hover();
    await page.locator(".astryx-tooltip").filter({ hasText: name }).waitFor();
  }
}, 45_000);

it("keeps focus as an icon label changes and shows the next clipped label on Tab", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Bold" }).press("Space");
  await page.locator('button[aria-label="Remove bold"]:focus').waitFor();
  await page.keyboard.press("Tab");
  await page
    .locator(".astryx-tooltip")
    .filter({ hasText: "Download all attachments" })
    .waitFor();
}, 45_000);
