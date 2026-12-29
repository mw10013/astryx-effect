import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("ai-chat-landing");
it("starts a coding prompt and sends it", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  await page.getByRole("button", { name: "Coding", exact: true }).click();
  await page.getByRole("button", { name: "Debug my code" }).click();
  const editor = page.getByRole("textbox", { name: "Ask anything" });
  assert.include(
    await editor.textContent(),
    "Help me debug the following code:",
  );
  assert.isTrue(
    await editor.evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.type(" sample");
  assert.match((await editor.textContent()) ?? "", /code:\s+sample$/u);
  await page.keyboard.press("Enter");
  await page.getByText("Demo: the message would be sent here").waitFor();
}, 60_000);
it("inserts a reference on a phone", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Ask anything" });
  await editor.fill("Keep this draft");
  await editor.press("Control+a");
  await page.getByRole("button", { name: "Reference" }).click();
  await page.getByRole("menuitem", { name: /Cindy Zhang/u }).click();
  await editor.getByText("Cindy Zhang", { exact: true }).waitFor();
  assert.include(await editor.textContent(), "Keep this draft");
  await page.getByRole("button", { name: "Start dictation" }).waitFor();
  await page.getByRole("button", { name: "Writing", exact: true }).click();
  await page
    .getByRole("button", { name: "Draft a professional email" })
    .waitFor();
  const main = page.getByRole("main");
  assert.isTrue(await main.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.isTrue(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}, 60_000);
