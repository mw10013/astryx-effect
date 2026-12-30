import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("code-block");

it("updates the mounted live region after copying code", async () => {
  const page = await newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await page.goto("/?copy");
  const copy = page.getByRole("button", { name: "Copy code" });
  await copy.waitFor();
  const region = page.locator(".astryx-code-block").getByRole("status");
  assert.equal(await region.textContent(), "");
  await copy.click();
  await region.getByText("Copied", { exact: true }).waitFor();
  await region.evaluate((node) => {
    new MutationObserver(() => {
      if (node.textContent === "") node.dataset.reannounced = "";
    }).observe(node, { childList: true });
  });
  await page.getByRole("button", { name: "Copied", exact: true }).click();
  await page
    .locator("[data-reannounced]")
    .getByText("Copied", { exact: true })
    .waitFor();
}, 60_000);

it("only adds a disclosure above the threshold and keeps long lines in chunks", async () => {
  const page = await newPage();
  await page.goto("/");
  const disclosures = page.getByRole("button", { name: "Release log" });
  const trigger = disclosures.first();
  await trigger.waitFor();
  assert.equal(await page.getByRole("button", { name: "Summary" }).count(), 0);
  const id = await trigger.getAttribute("aria-controls");
  assert.isNotNull(id);
  const group = page.locator(`[id="${id}"]`);
  assert.equal(await group.locator("code > div").count(), 6);
  assert.equal(await group.locator("[data-line]").count(), 110);
  assert.isAbove(await group.evaluate((element) => element.scrollWidth), 1000);
  await group.locator('[data-line="1"] .astryx-token-keyword').waitFor();
  await trigger.press("Space");
  await group.waitFor({ state: "hidden" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.equal(await disclosures.nth(1).getAttribute("aria-expanded"), "true");
  await trigger.press("Enter");
  await group.waitFor();
  await group.locator('[data-line="110"]').scrollIntoViewIfNeeded();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
}, 60_000);
