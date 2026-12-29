import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("selectable-card-group");

it("names the radio group, picks one enabled card and clears it on a second pick", async () => {
  const page = await newPage();
  await page.goto("/");
  const group = page.getByRole("radiogroup", { name: "Plan" });
  const starter = group.getByRole("radio", { name: "Starter" });
  const team = group.getByRole("radio", { name: "Team" });
  await starter.waitFor();
  assert.isTrue(await starter.isChecked());
  assert.isTrue(
    await group.getByRole("radio", { name: "Enterprise" }).isDisabled(),
  );
  await starter.press("ArrowRight");
  await team.and(page.locator('[aria-checked="true"]')).waitFor();
  assert.isFalse(await starter.isChecked());
  const formPlan = () =>
    page.evaluate(() => new FormData(document.forms[0]).get("plan"));
  await team.press("Enter");
  assert.strictEqual(await formPlan(), "team");
  await team.press("Space");
  const selected = group.locator('[role="radio"][aria-checked="true"]');
  await selected.waitFor({ state: "detached" });
  assert.isNull(await formPlan());
  await team.click();
  await team.and(selected).waitFor();
  await team.click();
  await selected.waitFor({ state: "detached" });
}, 60_000);

it("toggles multiple cards independently and submits their configured name", async () => {
  const page = await newPage();
  await page.goto("/");
  const group = page.getByRole("group", { name: "Add-ons" });
  const backups = group.getByRole("checkbox", { name: "Backups" });
  const exports = group.getByRole("checkbox", { name: "Exports" });
  await backups.press("Space");
  await exports.click();
  await exports.and(page.locator('[aria-checked="true"]')).waitFor();
  assert.isTrue(await backups.isChecked());
  assert.deepEqual(
    await page.evaluate(() => new FormData(document.forms[0]).getAll("addOns")),
    ["backups", "exports"],
  );
}, 60_000);
