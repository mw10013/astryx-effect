import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("shell-nav");

it("opens the palette from the View menu, and returns focus to View when it closes", async () => {
  const page = await newPage();
  page.setDefaultTimeout(5000);
  await page.goto("/", { timeout: 30_000 });
  const view = page.getByRole("button", { name: "View", exact: true });
  const item = page.getByRole("menuitem", { name: /^Command Palette/u });
  const palette = page
    .getByRole("dialog")
    .filter({ has: page.getByRole("combobox") });
  const focused = () =>
    page.evaluate(
      () =>
        document.activeElement?.getAttribute("aria-label") ??
        document.activeElement?.textContent,
    );
  for (const pick of [
    () => item.click(),
    async () => {
      await item.focus();
      await page.keyboard.press("Enter");
    },
  ]) {
    await view.click();
    await item.waitFor();
    await pick();
    await palette.waitFor();
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("role") === "combobox",
    );
    await page.keyboard.press("Escape");
    await palette.waitFor({ state: "detached" });
    await page.waitForTimeout(200);
    assert.strictEqual(await focused(), "View", await focused());
  }
}, 60_000);

it("opens the palette from the phone drawer, and returns focus to the drawer's opener", async () => {
  const page = await newPage();
  page.setDefaultTimeout(5000);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/", { timeout: 30_000 });
  const opener = page.getByRole("button", { name: "Open navigation" });
  await opener.click();
  await page.getByRole("button", { name: "View", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Command Palette/u }).click();
  const palette = page
    .getByRole("dialog")
    .filter({ has: page.getByRole("combobox") });
  await palette.waitFor();
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("role") === "combobox",
  );
  await page.keyboard.press("Escape");
  await palette.waitFor({ state: "detached" });
  await page.waitForFunction(
    () =>
      document.activeElement?.getAttribute("aria-label") === "Open navigation",
  );
}, 60_000);
