import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("tooltip");

describe("Tooltip", () => {
  it("shows its text on hover, describes its trigger while closed, and closes before its dialog", async () => {
    const page = await newPage();
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "Folders" });
    const button = page.getByRole("button", { name: "Jump" });
    const tooltip = page.getByRole("tooltip", { name: "Jump to a folder" });
    await dialog.waitFor();

    const description = page.locator(
      `[id="${(await button.getAttribute("aria-describedby")) ?? ""}"]`,
    );
    assert.strictEqual(await description.textContent(), "Jump to a folder");
    assert.isFalse(await tooltip.isVisible());

    await button.hover();
    await tooltip.waitFor();

    await page.keyboard.press("Escape");
    await tooltip.waitFor({ state: "hidden" });
    await page.waitForTimeout(300);
    assert.isTrue(await dialog.isVisible(), "Escape closed the dialog too");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }, 60_000);
});
