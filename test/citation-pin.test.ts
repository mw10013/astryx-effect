import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("citation-pin");

it("renders safe references as links and blocked URLs as named text", async () => {
  const page = await newPage();
  await page.goto("/");
  const link = page.locator("a[role=doc-noteref]");
  const blocked = page.getByRole("group", {
    name: "Citation 2: Invalid source",
  });
  await blocked.waitFor();
  assert.equal(await link.getAttribute("href"), "/templates");
  assert.equal(await link.getAttribute("target"), "_blank");
  assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
  assert.equal(
    await link.getAttribute("aria-label"),
    "Citation 1: Release notes",
  );
  assert.equal(await blocked.getAttribute("href"), null);
  assert.equal(await blocked.textContent(), "2");
}, 60_000);

it("keeps a disabled pin in the Tab order and blocks activation", async () => {
  const page = await newPage();
  await page.goto("/");
  const pins = page.getByRole("button", { name: "Open review threads" });
  const button = pins.first();
  const disabled = pins.last();
  await button.waitFor();
  assert.equal(await pins.count(), 2);
  assert.equal(await disabled.locator(".astryx-avatar-fallback").count(), 1);
  assert.equal(await button.locator(".astryx-avatar").count(), 2);
  assert.equal(
    await button
      .locator(".astryx-avatar-group-overflow")
      .getAttribute("aria-label"),
    "2 more",
  );
  assert.equal(await button.locator(".astryx-status-dot").count(), 1);

  await button.click();
  await page.locator("output").getByText("1", { exact: true }).waitFor();
  await page.keyboard.press("Space");
  await page.locator("output").getByText("2", { exact: true }).waitFor();
  assert.isTrue(
    await button.evaluate((element) => document.activeElement === element),
  );
  assert.equal(await button.getAttribute("aria-disabled"), "true");
  await page.keyboard.press("Tab");
  assert.equal(await disabled.getAttribute("aria-disabled"), "true");
  assert.isTrue(
    await disabled.evaluate((element) => document.activeElement === element),
  );
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("output").textContent(), "2");
}, 60_000);
