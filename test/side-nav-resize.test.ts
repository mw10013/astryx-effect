import { assert, it } from "@effect/vitest";
import type { Page } from "playwright";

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

const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element === null || element === document.body
      ? "page"
      : (element.getAttribute("aria-label") ?? element.textContent);
  });

const waitForFocus = (page: Page, name: string) =>
  page
    .waitForFunction(
      (name) =>
        document.activeElement?.getAttribute("aria-label") === name ||
        document.activeElement?.textContent === name,
      name,
      { timeout: 2000 },
    )
    .catch(() => undefined);

it("moves focus to the collapse button when a collapse takes the focused handle", async () => {
  const page = await newPage();
  await page.goto("/");
  const resize = page.getByRole("separator", { name: "Resize sidebar" });
  const expand = page.getByRole("button", { name: "Expand sidebar" });

  await resize.press("Enter");
  await expand.waitFor();
  await waitForFocus(page, "Expand sidebar");
  assert.equal(await focused(page), "Expand sidebar");

  await page.keyboard.press("Enter");
  await resize.waitFor();
  await resize.focus();
  await resize.dblclick();
  await expand.waitFor();
  await waitForFocus(page, "Expand sidebar");
  assert.equal(await focused(page), "Expand sidebar");
}, 60_000);

it("leaves focus alone when the handle did not hold it", async () => {
  const page = await newPage();
  await page.goto("/");
  const resize = page.getByRole("separator", { name: "Resize sidebar" });
  const expand = page.getByRole("button", { name: "Expand sidebar" });

  await page.getByRole("link", { name: "Inbox" }).focus();
  await resize.dblclick();
  await expand.waitFor();
  await page.waitForTimeout(200);
  assert.equal(await focused(page), "Inbox");

  await expand.click();
  await resize.focus();
  await resize.blur();
  await page.waitForTimeout(50);
  await resize.dblclick();
  await expand.waitFor();
  await page.waitForTimeout(200);
  assert.equal(await focused(page), "page");

  await expand.click();
  await resize.waitFor();
  await page.evaluate(() => {
    const gone = document.createElement("button");
    document.querySelector("nav")?.append(gone);
    gone.focus();
    gone.remove();
  });
  await resize.dblclick();
  await expand.waitFor();
  await page.waitForTimeout(200);
  assert.equal(await focused(page), "page");
}, 60_000);

it("without a collapse button, moves focus to the first row the rail keeps", async () => {
  const page = await newPage();
  await page.goto("/no-button.html");
  const resize = page.getByRole("separator", { name: "Resize sidebar" });

  await resize.press("Enter");
  await resize.waitFor({ state: "detached" });
  await waitForFocus(page, "Inbox");
  assert.equal(await focused(page), "Inbox");
}, 60_000);
