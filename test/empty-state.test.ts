import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("empty-state");

it("speaks only the new empty message and keeps search focus", async () => {
  const page = await newPage();
  const loading = Promise.withResolvers<undefined>();
  await page.route("**/loading.svg", async (route) => {
    await loading.promise;
    await route.fulfill({ status: 204 });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const search = page.getByRole("textbox", { name: "Search fruit" });
  const status = page.getByRole("status");
  await status.waitFor();
  loading.resolve(undefined);
  await page.waitForLoadState();
  // Allow the live region’s delayed write to run before checking silence.
  await page.waitForTimeout(150);
  assert.deepStrictEqual(await status.allTextContents(), [""]);
  await page
    .getByRole("heading", { name: "No results found", level: 2 })
    .waitFor();
  await page.getByRole("button", { name: "Clear search" }).click();
  await status.waitFor({ state: "detached" });
  for (const query of ["kiwi", "plum"]) {
    await search.fill(query);
    const message = `No results found Nothing matches "${query}". Try another search.`;
    await status.filter({ hasText: message }).waitFor();
    assert.deepStrictEqual(await status.allTextContents(), [message]);
    assert.isTrue(
      await search.evaluate((node) => node === document.activeElement),
    );
  }
}, 60_000);

it("leaves announcements to an enclosing live region", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.locator("#mounted").evaluate((node) => {
    node.setAttribute("aria-live", "polite");
  });
  await page.getByRole("textbox", { name: "Search fruit" }).fill("plum");
  await page.getByRole("heading", { name: "No results found" }).waitFor();
  assert.strictEqual(await page.getByRole("status").count(), 0);
}, 60_000);
