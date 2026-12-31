import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("loading");

it("keeps focus and the button name while announcing loading once", async () => {
  const page = await newPage();
  await page.goto("/");
  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.press("Enter");
  const status = page.getByRole("status");
  await status.filter({ hasText: "Loading" }).waitFor();
  assert.strictEqual(await status.count(), 1);
  assert.strictEqual(await save.getAttribute("aria-busy"), "true");
  assert.isTrue(await save.evaluate((node) => node === document.activeElement));
  await status.waitFor({ state: "detached" });
  assert.isTrue(await save.evaluate((node) => node === document.activeElement));
}, 60_000);

it("announces each standalone spinner mount and skips hidden and live content", async () => {
  const page = await newPage();
  await page.goto("/");
  const status = page.getByRole("status");
  for (const name of ["Load photos", "Load photos", "Toggle"]) {
    const photos = name === "Load photos";
    const message = photos ? "Loading photos" : "Cargando";
    await page.getByRole("button", { name }).click();
    await status.filter({ hasText: message }).waitFor();
    assert.strictEqual(await status.count(), 1);
    await page.getByRole("progressbar", { name: message }).waitFor();
    await page
      .getByRole("button", { name: photos ? "Cancel" : "Toggle" })
      .click();
    await status.waitFor({ state: "detached" });
  }
}, 60_000);

it("exposes the busy checkbox without a separate loading announcement", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle" }).click();
  const checkbox = page.getByRole("checkbox", { name: "Audit log" });
  await checkbox.waitFor();
  assert.strictEqual(await checkbox.getAttribute("aria-busy"), "true");
  assert.strictEqual(await checkbox.getByRole("progressbar").count(), 0);
}, 60_000);

it("announces each thumbnail upload once and skips the processing skeleton", async () => {
  const page = await newPage();
  await page.goto("/");
  const status = page.getByRole("status");
  await page.getByRole("group", { name: "scan.png" }).waitFor();
  assert.strictEqual(await status.count(), 0);
  for (const message of ["Loading", "Cargando"]) {
    await page.getByRole("button", { name: "Start upload" }).click();
    await status.filter({ hasText: message }).waitFor();
    if (message === "Loading") {
      await page.getByRole("button", { name: "Spanish" }).click();
      await page
        .locator('[lang="es-MX"]')
        .getByRole("button", { name: "Stop upload" })
        .waitFor();
      await page.waitForTimeout(150);
      assert.strictEqual(await status.textContent(), "Loading");
    }
    assert.strictEqual(await status.count(), 1);
    assert.strictEqual(await page.getByRole("progressbar").count(), 0);
    await page.getByRole("button", { name: "Stop upload" }).click();
    await status.waitFor({ state: "detached" });
  }
}, 60_000);
