import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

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

it("drags the lens without picking until release and rejects unavailable targets", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?fill");
  const day = page.getByRole("radio", { name: "Day" });
  const lens = page.locator('[role="radiogroup"] > span[aria-hidden]');
  await lens.waitFor();
  for (const name of ["Week", "Year", "Last month"]) {
    const target = page.getByRole("radio", { name });
    await day.hover();
    await page.mouse.down();
    await target.hover();
    assert.deepStrictEqual(
      await lens.boundingBox(),
      await target.boundingBox(),
    );
    assert.equal(await day.getAttribute("aria-checked"), "true");
    await page.mouse.up();
    if (name !== "Last month") {
      assert.deepStrictEqual(await lens.boundingBox(), await day.boundingBox());
      assert.equal(await day.getAttribute("aria-checked"), "true");
    }
  }
  await page
    .locator("[aria-checked=true]:focus")
    .filter({ hasText: "Last month" })
    .waitFor();
  await page.keyboard.press("ArrowLeft");
  await page.getByRole("radio", { name: "Day", checked: true }).waitFor();
}, 20_000);

it("cancels a touch drag, leaves vertical scroll to the page and picks on lift", async () => {
  const page = await newPage({ hasTouch: true, reducedMotion: "reduce" });
  await page.goto("/");
  await page.addStyleTag({
    content: "body { padding-top: 250px; height: 200vh }",
  });
  const touch = await touchOf(page);
  const center = (name: string) =>
    page.getByRole("radio", { name }).evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.left + box.width / 2, box.top + box.height / 2] as const;
    });
  const day = await center("Day");
  const month = await center("Last month");
  const lens = page.locator('[role="radiogroup"] > span[aria-hidden]');
  await touch.down(day);
  await touch.move(day, month);
  await touch.cancel();
  assert.deepStrictEqual(
    await lens.boundingBox(),
    await page.getByRole("radio", { name: "Day" }).boundingBox(),
  );
  await touch.drag(day, month);
  await page
    .getByRole("radio", { name: "Last month", checked: true })
    .waitFor();
  const from = await center("Last month");
  await touch.drag(from, [from[0], from[1] - 150]);
  assert.isTrue(await page.evaluate(() => scrollY > 0));
}, 20_000);

for (const state of ["disabled", "readonly"]) {
  it(`leaves the lens in place in a ${state} group`, async () => {
    const page = await newPage({ reducedMotion: "reduce" });
    await page.goto(`/?${state}`);
    const day = page.getByRole("radio", { name: "Day" });
    const lens = page.locator('[role="radiogroup"] > span[aria-hidden]');
    await day.hover();
    await page.mouse.down();
    await page.getByRole("radio", { name: "Last month" }).hover();
    assert.deepStrictEqual(await lens.boundingBox(), await day.boundingBox());
    await page.mouse.up();
    assert.equal(await day.getAttribute("aria-checked"), "true");
  }, 20_000);
}

it("drags from a replacement radio at the same selected index", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Replace" }).click();
  const today = page.getByRole("radio", { name: "Today" });
  const month = page.getByRole("radio", { name: "Last month" });
  await today.hover();
  await page.mouse.down();
  await month.hover();
  await page.mouse.up();
  await page.getByRole("radio", { name: "Last month", checked: true }).waitFor({
    timeout: 3000,
  });
}, 20_000);

it("shows the arrow hint once on keyboard entry after pointer use", async () => {
  const page = await newPage();
  await page.goto("/");
  const day = page.getByRole("radio", { name: "Day" });
  const hint = page.locator('[role="radiogroup"] > :popover-open');
  await day.click();
  assert.equal(await hint.count(), 0);
  await page.getByRole("button", { name: "Replace" }).focus();
  await page.keyboard.press("Tab");
  await hint.waitFor({ timeout: 3000 });
  assert.deepStrictEqual(await hint.locator("kbd").allTextContents(), [
    "←",
    "→",
    "↑",
    "↓",
  ]);
  assert.equal(await hint.getAttribute("aria-hidden"), "true");
  await page.keyboard.press("ArrowRight");
  await page
    .locator('[role="radio"][aria-checked=true]')
    .filter({ hasText: "Last month" })
    .waitFor();
  assert.equal(await hint.count(), 0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  assert.equal(await hint.count(), 0);
}, 20_000);

for (const key of ["Escape", "Shift+Tab"]) {
  it(`dismisses the keyboard hint on ${key} without picking`, async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Replace" }).focus();
    await page.keyboard.press("Tab");
    const hint = page.locator('[role="radiogroup"] > :popover-open');
    await hint.waitFor({ timeout: 3000 });
    await page.keyboard.press(key);
    assert.equal(await hint.count(), 0);
    assert.equal(
      await page
        .getByRole("radio", { name: "Day" })
        .getAttribute("aria-checked"),
      "true",
    );
  }, 20_000);
}

for (const orientation of ["horizontal", "vertical"]) {
  it(`gives nested segments their own hint in a ${orientation} toolbar`, async () => {
    const page = await newPage();
    await page.goto(`/?toolbar=${orientation}`);
    await page.getByRole("button", { name: "Replace" }).focus();
    await page.keyboard.press("Tab");
    const open = page.locator(":popover-open");
    await page.locator('[role="radiogroup"] > :popover-open').waitFor();
    assert.equal(await open.count(), 1);
    assert.deepStrictEqual(
      await open.locator("kbd:visible").allTextContents(),
      ["←", "→"],
    );
    await page.keyboard.press("Escape");
    assert.equal(await open.count(), 0);
    await page.keyboard.press("Tab");
    await page.locator('[role="toolbar"] > :popover-open').waitFor();
    const vertical = orientation === "vertical";
    assert.deepStrictEqual(
      await open.locator("kbd:visible").allTextContents(),
      vertical ? ["↑", "↓"] : ["←", "→"],
    );
    await page.keyboard.press(vertical ? "ArrowDown" : "ArrowRight");
    await page.locator("button:focus").filter({ hasText: "Move" }).waitFor();
    assert.equal(await open.count(), 0);
  }, 20_000);
}
