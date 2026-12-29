import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("theme-showcase");

it("previews purchases, sends suggested questions and filters inventory", async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Add to cart").first().click();
  assert.equal(await button("Add to cart").count(), 2);
  await page.getByRole("radio", { name: /Express Shipping/u }).click();
  await button("Pay now").click();
  await page.getByText("Payment preview only").waitFor();
  await button("Start a return").click();
  await button("Send").click();
  await page
    .getByText("Start a return", { exact: true })
    .filter({ visible: true })
    .nth(1)
    .waitFor();
  const chat = page.locator(".astryx-chat-layout");
  const height = await chat.evaluate((element) => element.clientHeight);
  for (let index = 0; index < 8; index++) {
    await button("Reschedule delivery").click();
    await button("Send").click();
  }
  await page.waitForFunction(() => {
    const element = document.querySelector(".astryx-chat-layout");
    return (
      element !== null &&
      element.scrollTop > 0 &&
      element.scrollHeight - element.clientHeight - element.scrollTop <= 1
    );
  });
  assert.equal(await chat.evaluate((element) => element.clientHeight), height);
  assert.equal(await page.getByRole("link", { name: /Order #/u }).count(), 5);
  await page.getByRole("textbox", { name: "Search inventory" }).fill("wallet");
  const table = page.getByRole("table");
  await table.getByText("Leather Wallet", { exact: true }).waitFor();
  assert.equal(await table.getByText("Minimalist Watch").count(), 0);
}, 60_000);
it("resets sign-in on a phone and fits the viewport", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/");
  const signIn = page.getByRole("button", { name: "Sign in" }).first();
  await signIn.click();
  const dialog = page.getByRole("dialog", { name: "Sign in" });
  const email = dialog.getByLabel("Email");
  await email.fill("test@example.org");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await dialog.waitFor({ state: "hidden" });
  await signIn.click();
  assert.equal(await email.inputValue(), "");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.isTrue(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}, 60_000);
