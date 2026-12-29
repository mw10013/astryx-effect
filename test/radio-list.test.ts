import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("radio-list");

it("clears the selected radio by label and Space and keeps arrow navigation", async () => {
  const page = await newPage();
  await page.goto("/");
  const team = page.getByRole("radio", { name: "Team" });
  const free = page.getByRole("radio", { name: "Free" });
  const selected = page.getByRole("radio", { checked: true });
  await page.getByText("Team", { exact: true }).click();
  assert.strictEqual(await selected.count(), 0);
  assert.strictEqual(await page.locator('input[name="plan"]').count(), 0);
  await free.click();
  await free.press("ArrowDown");
  assert.strictEqual(await team.getAttribute("aria-checked"), "true");
  await team.press("Space");
  assert.strictEqual(await selected.count(), 0);
}, 60_000);

it("keeps a pick on fixed and read-only radios", async () => {
  const page = await newPage();
  for (const query of ["fixed", "readonly", "locked"]) {
    await page.goto(`/?${query}`);
    const team = page.getByRole("radio", { name: "Team" });
    await team.click();
    assert.strictEqual(await team.getAttribute("aria-checked"), "true");
  }
}, 60_000);
