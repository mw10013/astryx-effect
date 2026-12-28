import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("incident-console");
const checkout = "Checkout API elevated 5xx rate";
const indexing = "Search indexing lag above 30 minutes";

it("keeps the incident open after it moves out of the filtered queue", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("radio", { name: "Investigating" }).click();
  const details = page.getByRole("complementary", { name: "Incident details" });
  await details.getByRole("button", { name: "Mark mitigated" }).click();
  await page.getByText("2 investigating", { exact: true }).waitFor();
  assert.equal(await page.getByRole("main").getByText(checkout).count(), 0);
  await details.getByRole("heading", { name: checkout }).waitFor();
  await details.getByRole("button", { name: "Resolve", exact: true }).click();
  await details.getByRole("button", { name: "Reopen" }).click();
  await page.getByRole("main").getByText(checkout).waitFor();
  await page.close();
}, 45_000);

it("keeps the selection when widening and leaves the sheet closed when narrowing again", async () => {
  const phone = { width: 390, height: 844 };
  const page = await newPage({ viewport: phone });
  await page.goto("/");
  await page.getByRole("heading", { name: "Incidents", exact: true }).waitFor();
  await page.getByRole("complementary").waitFor({ state: "hidden" });
  await page.getByRole("main").getByText(indexing).click();
  const sheet = page.getByRole("dialog", { name: indexing });
  await sheet.waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page
    .getByRole("complementary")
    .getByRole("heading", { name: indexing })
    .waitFor();
  await page.setViewportSize(phone);
  await page.getByRole("complementary").waitFor({ state: "hidden" });
  assert.isFalse(await sheet.isVisible());
  await page.close();
}, 45_000);
