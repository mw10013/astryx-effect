import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("ai-chat");
const title = "JWT Token Refresh: Design & Rollout";

it("opens and closes the design document and switches composer mode", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Close document").click();
  assert.equal(await page.getByRole("heading", { name: title }).count(), 0);
  await button(`Open ${title}`).click();
  await page.getByRole("heading", { name: title }).waitFor();
  await button("Ask").click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await button("Edit").waitFor();
  const editor = page.getByRole("textbox", { name: "Message" });
  await editor.fill("Add a rollout section");
  await editor.press("Enter");
  await page.getByText("Demo: your message would send here").waitFor();
}, 60_000);

it("shows the document in a dialog on a phone", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  const open = page.getByRole("button", { name: `Open ${title}` });
  await open.click();
  const dialog = page.getByRole("dialog", { name: title });
  await dialog.getByRole("heading", { name: "Overview" }).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.isTrue(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}, 60_000);

it("keeps the document width after reloading", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  const handle = page.getByRole("separator", { name: "Resize artifact panel" });
  await handle.press("ArrowLeft");
  await page.waitForFunction(
    () => localStorage.getItem("astryx-effect.ai-chat.panel-width") === "650",
  );
  await page.reload();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[role="separator"][aria-label="Resize artifact panel"]')
        ?.getAttribute("aria-valuenow") === "650",
  );
}, 60_000);
