import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
const newPage = clientPages("editor");
it("edits a new block, moves it above another layer and deletes it", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Hero", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Heading", exact: true })
    .fill("Welcome");
  const canvas = page.getByRole("main");
  await canvas.getByRole("heading", { name: "Welcome" }).waitFor();
  await page.getByRole("tab", { name: "Blocks" }).click();
  await page.getByRole("button", { name: "Move up" }).last().click();
  const cards = canvas.getByRole("button", { name: /^Edit /u });
  assert.deepEqual(
    await cards.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label")),
    ),
    [
      "Edit Recent Transactions",
      "Edit Syncing State",
      "Edit Hero",
      "Edit Trust Notice",
    ],
  );
  await page.getByRole("button", { name: "Delete" }).nth(2).click();
  await canvas
    .getByRole("heading", { name: "Welcome" })
    .waitFor({ state: "hidden" });
  await page.getByRole("tab", { name: "Properties" }).click();
  await page.getByText("No block selected").waitFor();
  await page.close();
}, 45_000);
it("opens properties over the phone preview and keeps the edit after closing", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  await page.getByRole("button", { name: "Edit", exact: true }).waitFor();
  await page.getByRole("button", { name: "Edit Trust Notice" }).click();
  const dialog = page.getByRole("dialog", { name: "Customize" });
  await dialog
    .getByRole("textbox", { name: "Heading", exact: true })
    .fill("Trusted devices");
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByRole("main").getByText("Trusted devices").waitFor();
  await page.close();
}, 45_000);
