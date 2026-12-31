import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("tab-list");

describe("TabList navigation", () => {
  it("renders links with the current page and reveals the focused link", async () => {
    const page = await newPage();
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Templates" });
    const current = nav.getByRole("link", { name: "File Explorer" });
    const incident = nav.getByRole("link", { name: "Incident Console" });
    await current.waitFor();

    assert.strictEqual(await current.getAttribute("aria-current"), "page");
    assert.strictEqual(
      await incident.getAttribute("href"),
      "/templates/incident-console",
    );

    await current.focus();
    const hint = nav
      .locator('[popover="manual"]:popover-open')
      .filter({ hasText: "to navigate" });
    await hint.waitFor();
    await page.keyboard.press("ArrowRight");
    await hint.waitFor({ state: "detached" });
    await page.keyboard.press("ArrowRight");
    await page.locator('a[href="/templates/incident-console"]:focus').waitFor();

    await nav.locator("[data-tab-scroll=start]").waitFor();
    await nav.locator("[data-tab-scroll=end]").waitFor();
    assert.isAbove(
      await incident.evaluate((link) => {
        const viewport = link.closest("[data-tab-viewport]");
        if (viewport === null) throw new Error("Missing tab viewport");
        const inset = Number(
          getComputedStyle(viewport).scrollPaddingRight.replace("px", ""),
        );
        return (
          viewport.getBoundingClientRect().right -
          link.getBoundingClientRect().right -
          inset
        );
      }),
      -1,
    );
    assert.strictEqual(await current.getAttribute("aria-current"), "page");
    assert.strictEqual(await incident.getAttribute("aria-current"), null);
  }, 60_000);

  it("pages in both directions and leaves focus on the link", async () => {
    const page = await newPage();
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Templates" });
    const current = nav.getByRole("link", { name: "File Explorer" });
    const start = nav.locator("[data-tab-scroll=start]");
    const end = nav.locator("[data-tab-scroll=end]");
    await current.focus();
    await end.click();
    await start.waitFor();
    await page.locator('a[href="/templates/file-explorer"]:focus').waitFor();

    await start.click();
    await start.waitFor({ state: "hidden" });
    await end.waitFor();
  }, 60_000);
});
