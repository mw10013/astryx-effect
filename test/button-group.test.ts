import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("button-group");

describe("ButtonGroup", () => {
  it("takes one tab stop, moves with the arrow keys and holds a menu's trigger", async () => {
    const page = await newPage();
    await page.goto("/");
    const focused = () =>
      page.evaluate(
        () =>
          document.activeElement?.getAttribute("aria-label") ??
          document.activeElement?.textContent,
      );
    const log = page.locator("output");
    await page.getByRole("toolbar", { name: "Save" }).waitFor();

    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(), "Save");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.activeElement?.textContent === "Undo",
    );
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-label") === "More",
    );
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Save a copy" }).click();
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "save, copy",
    );
    assert.strictEqual(await log.textContent(), "save, copy");

    await page.getByRole("button", { name: "More" }).focus();
    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(), "After");
  }, 60_000);

  it("keeps a menu shut while the group is disabled", async () => {
    const page = await newPage();
    await page.goto("/");
    const more = page.getByRole("button", { name: "More" });
    const item = page.getByRole("menuitem", { name: "Save a copy" });
    await more.press("Enter");
    await item.waitFor();
    await page.keyboard.press("Escape");
    await item.waitFor({ state: "hidden" });

    await page.getByRole("button", { name: "Disable" }).click();
    await page.locator('[aria-label="More"][aria-disabled="true"]').waitFor();
    await more.press("Enter");
    await page.waitForTimeout(200);
    assert.strictEqual(await item.isVisible(), false);
    await more.click({ force: true });
    await page.waitForTimeout(200);
    assert.strictEqual(await item.isVisible(), false);
  }, 60_000);

  it("rounds its two ends alone, a menu's trigger among them", async () => {
    const page = await newPage();
    await page.goto("/");
    const isRounded = (name: string) =>
      page.getByRole("button", { name, exact: true }).evaluate((button) => {
        const { borderTopLeftRadius, borderTopRightRadius } =
          getComputedStyle(button);
        return [borderTopLeftRadius, borderTopRightRadius].map(
          (radius) => radius !== "0px",
        );
      });
    assert.deepStrictEqual(await isRounded("Save"), [true, false]);
    assert.deepStrictEqual(await isRounded("Undo"), [false, false]);
    assert.deepStrictEqual(await isRounded("More"), [false, true]);
  }, 60_000);
});

it("moves focus through grouped links, then tabs to a token", async () => {
  const page = await newPage();
  await page.goto("/");
  const preview = page.getByRole("link", { name: "Preview File Explorer" });
  const full = page.getByRole("link", {
    name: "Open File Explorer in a new tab",
  });
  await preview.press("ArrowRight");
  await page.locator('a[href="/templates/file-explorer/full"]:focus').waitFor();
  assert.equal(await full.getAttribute("rel"), "noopener");
  assert.equal(await full.getAttribute("target"), "_blank");
  await page.keyboard.press("Tab");
  await page.locator('a[href="/templates/kanban-board"]:focus').waitFor();
  await page.keyboard.press("Tab");
  await page.locator('a[aria-disabled="true"]:focus').waitFor();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Remove Roadmap" }).click();
  await page.locator("output").filter({ hasText: "removed" }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.close();
}, 45_000);
