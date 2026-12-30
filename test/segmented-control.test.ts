import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("segmented-control");

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  it(`tracks the checked radio with motion set to ${reducedMotion}`, async () => {
    const page = await newPage({ reducedMotion });
    await page.goto(reducedMotion === "reduce" ? "/?fill" : "/");
    const day = page.getByRole("radio", { name: "Day" });
    const month = page.getByRole("radio", { name: "Last month" });
    const lens = page.locator('[role="radiogroup"] > span[aria-hidden]');
    await lens.waitFor({ timeout: 8000 });
    assert.deepStrictEqual(await lens.boundingBox(), await day.boundingBox());
    await page.evaluate(() => {
      document.addEventListener("transitionrun", (event) => {
        if (event.propertyName === "left") document.body.dataset.slid = "yes";
      });
    });
    await day.press("ArrowRight");
    await page
      .locator("[aria-checked=true]")
      .filter({ hasText: "Last month" })
      .waitFor({ timeout: 3000 });
    assert.isTrue(
      await month.evaluate((node) => node === document.activeElement),
    );
    await page.waitForFunction(
      () => {
        const lens = document.querySelector('[role="radiogroup"] > span');
        return (
          lens?.getBoundingClientRect().left ===
          document.querySelector("[aria-checked=true]")?.getBoundingClientRect()
            .left
        );
      },
      undefined,
      { timeout: 3000 },
    );
    assert.deepStrictEqual(await lens.boundingBox(), await month.boundingBox());
    assert.equal(
      await page.locator("body").getAttribute("data-slid"),
      reducedMotion === "reduce" ? null : "yes",
    );
    await page.getByRole("radio", { name: "Year" }).click();
    assert.equal(await month.getAttribute("aria-checked"), "true");
  }, 20_000);
}

it("keeps the lens aligned after an ancestor finishes scaling", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  const ancestor = page.locator("#mounted");
  await ancestor.evaluate((node) => {
    node.style.transform = "scale(0.8, 0.9)";
  });
  const month = page.getByRole("radio", { name: "Last month" });
  await month.click();
  await page
    .locator('[aria-checked="true"]')
    .filter({ hasText: "Last month" })
    .waitFor();
  await ancestor.evaluate((node) => {
    node.style.transform = "";
  });
  const lens = page.locator('[role="radiogroup"] > span[aria-hidden]');
  assert.deepStrictEqual(await lens.boundingBox(), await month.boundingBox());
}, 20_000);
