import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
const newPage = clientPages("canvas-editor");
it("edits the poster and switches documents", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Content" }).fill("Visit Salzburg");
  await page.getByRole("heading", { name: "Visit Salzburg" }).waitFor();
  await page.getByRole("button", { name: "New document" }).click();
  await page.getByRole("button", { name: "Close Untitled 2" }).click();
  assert.equal(await page.getByText("Untitled 2", { exact: true }).count(), 0);
  await page.getByText("Photo", { exact: true }).click();
  await page.getByText("Filters", { exact: true }).waitFor();
}, 60_000);

it("keeps the poster and zoom controls on a phone", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  await page.getByRole("heading", { name: /weekend in salzburg/iu }).waitFor();
  await page.getByRole("combobox", { name: "Zoom" }).waitFor();
  assert.equal(await page.getByRole("tree").count(), 0);
}, 60_000);
