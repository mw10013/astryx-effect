import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
const newPage = clientPages("file-explorer");
it("replaces deeper columns, shows file details and backs out one level", async () => {
  const page = await newPage();
  await page.goto("/");
  const back = page.getByRole("button", { name: "Go back" });
  await page.getByText("APP Document").first().waitFor();
  await page.getByText("Documents", { exact: true }).click();
  assert.equal(await page.getByText("Chrome Apps").count(), 0);
  await page.getByText("Work", { exact: true }).click();
  await page.getByText("Q1-report.xlsx").click();
  await page.getByText("XLSX Document").first().waitFor();
  await back.click();
  await page.getByText("Information").waitFor({ state: "hidden" });
  await back.click();
  await back.click();
  assert.isTrue(await back.isDisabled());
  await page.getByText("Public", { exact: true }).click();
  await page.getByText("Drop Box", { exact: true }).click();
  await page.getByRole("radio", { name: "Grid" }).click();
  await page.getByText("Demo: the grid view would show here").first().waitFor();
  await page.close();
}, 45_000);
