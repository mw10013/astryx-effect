import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("messaging-shell");

it("replies in a thread and sends a message to a different channel", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  const reply = page.getByRole("textbox", { name: "Reply in thread" });
  await reply.fill("Let's use balanced density.");
  await reply.press("Enter");
  await page
    .getByText("Let's use balanced density.", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Close thread" }).click();
  assert.isTrue(
    await page
      .getByRole("button", { name: "3 replies" })
      .evaluate((el) => el === document.activeElement),
  );
  const search = page.getByRole("textbox", { name: "Jump to" });
  await search.fill("random");
  await page.getByText("random", { exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Message #random" });
  await editor.fill("Lunch at noon?");
  await editor.press("Enter");
  await page.getByText("Lunch at noon?", { exact: true }).waitFor();
  assert.equal(await reply.count(), 0);
}, 60_000);
it("opens the channel list on a phone", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "2 replies" });
  await trigger.click();
  const thread = page.getByRole("dialog", { name: "Thread" });
  const reply = thread.getByRole("textbox", { name: "Reply in thread" });
  await reply.fill("Looks good to me.");
  await reply.press("Enter");
  await thread.getByText("Looks good to me.", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await thread.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "3 replies" }).waitFor();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByText("frontend-guild", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Message #frontend-guild" })
    .waitFor();
  assert.isTrue(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}, 60_000);
