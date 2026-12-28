import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("ide");

it("opens files and restores the resized workspace after collapse", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("treeitem", { name: "Header.tsx", exact: true }).click();
  await page.getByRole("heading", { name: "Header.tsx" }).waitFor();
  await page.getByRole("radio", { name: "History" }).click();
  await page.getByText("Opened Counter.tsx").waitFor();
  const terminal = page.getByRole("separator", { name: "Resize terminal" });
  assert.equal(await terminal.getAttribute("aria-valuenow"), "300");
  await terminal.press("ArrowUp");
  await page
    .locator('[aria-label="Resize terminal"][aria-valuenow="310"]')
    .waitFor();
  await terminal.press("Enter");
  await page
    .getByRole("tab", { name: "Terminal" })
    .waitFor({ state: "hidden" });
  await terminal.press("Enter");
  await page.getByRole("tab", { name: "Terminal" }).waitFor();
  assert.equal(await terminal.getAttribute("aria-valuenow"), "310");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tree").waitFor({ state: "hidden" });
  await page
    .getByRole("radio", { name: "History" })
    .waitFor({ state: "hidden" });
  await terminal.waitFor();
  await page.close();
}, 45_000);
