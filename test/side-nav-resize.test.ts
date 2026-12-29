import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("side-nav-resize");
it("persists a committed width and collapses on release inside the threshold", async () => {
  const page = await newPage();
  await page.goto("/");
  const resize = page.getByRole("separator", { name: "Resize sidebar" });
  await resize.press("ArrowRight");
  await page.waitForFunction(
    () => localStorage.getItem("astryx-effect.sidenav-example.width") === "270",
  );
  await page.reload();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[aria-label="Resize sidebar"]')
        ?.getAttribute("aria-valuenow") === "270",
  );
  const bounds = await resize.boundingBox();
  assert.isNotNull(bounds);
  if (bounds === null) return;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 135, y, { steps: 6 });
  await page.waitForTimeout(90);
  await page.mouse.up();
  const expand = page.getByRole("button", { name: "Expand sidebar" });
  await expand.waitFor();
  await expand.click();
  await resize.waitFor();
  assert.equal(await resize.getAttribute("aria-valuenow"), "270");
}, 60_000);
