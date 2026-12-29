import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("overlay");

it("reveals on hover and clips to the base child's corners", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  const root = page.locator("#project");
  const scrim = root.locator(".astryx-overlay-scrim");
  await root.waitFor();
  assert.equal(
    await scrim.evaluate((element) => getComputedStyle(element).opacity),
    "0",
  );
  await root.hover({ position: { x: 10, y: 10 } });
  const preview = root.getByRole("button", { name: "Open preview" });
  await preview.click();
  await page.getByText("Preview opened").waitFor();
  assert.equal(
    await root.evaluate((element) => getComputedStyle(element).borderRadius),
    "12px",
  );
}, 60_000);

it("reveals a decorated host on keyboard focus", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?mode=focus");
  const root = page.locator("section#project");
  await root.getByText("Project photo").waitFor();
  await root.hover();
  assert.equal(
    await root
      .locator(".astryx-overlay-scrim")
      .evaluate((element) => getComputedStyle(element).opacity),
    "0",
  );
  const toggle = page.getByRole("button", { name: "Toggle overlay" });
  await toggle.focus();
  await page.keyboard.press("Tab");
  const preview = root.getByRole("button", { name: "Open preview" });
  assert.isTrue(
    await preview.evaluate((element) => document.activeElement === element),
  );
  assert.equal(
    await root
      .locator(".astryx-overlay-scrim")
      .evaluate((element) => getComputedStyle(element).opacity),
    "1",
  );
}, 60_000);

it("keeps a controlled closed scrim inert even on hover", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?mode=controlled");
  const root = page.locator("#project");
  const preview = root.getByRole("button", { name: "Open preview" });
  await root.hover();
  assert.equal(await preview.count(), 0);
  const toggle = page.getByRole("button", { name: "Toggle overlay" });
  await toggle.click();
  await preview.waitFor();
  await toggle.click();
  await preview.waitFor({ state: "hidden" });
}, 60_000);
