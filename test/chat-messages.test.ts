import { assert, it } from "@effect/vitest";
import type { BrowserContextOptions } from "playwright";

import { clientPages } from "./browser.ts";

declare global {
  interface Window {
    lengths: number[];
  }
}

const newPage = clientPages("chat-messages");

const open = async (options?: BrowserContextOptions) => {
  const page = await newPage(options);
  await page.goto("/");
  await page.getByRole("log", { name: "History" }).waitFor();
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const scrollTo = (end: "top" | "bottom") =>
    page.locator("#scroller").evaluate((scroller, top) => {
      scroller.scrollTo(0, top ? -scroller.scrollHeight : 0);
    }, end === "top");
  const asked = (times: number) =>
    page.getByText(`Asked ${String(times)}`, { exact: true }).waitFor();
  return { page, press, scrollTo, asked };
};

it("asks once for older messages at the top, and again only after they came or the user came back", async () => {
  const { page, press, scrollTo, asked } = await open();
  await asked(0);
  await scrollTo("top");
  await asked(1);
  const loading = page.getByText("Loading older messages");
  await loading.waitFor();
  const top = await loading.evaluate(
    (node) => node.parentElement?.getBoundingClientRect().top,
  );
  const scroller = await page.locator("#scroller").boundingBox();
  assert.isAtLeast(top ?? -1, scroller?.y ?? Infinity);
  await press("Fail");
  await page.getByText("Loading older messages").waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  await asked(1);
  await scrollTo("bottom");
  await page.waitForTimeout(100);
  await scrollTo("top");
  await asked(2);
  await press("Prepend");
  await page.getByText("Message 10", { exact: true }).waitFor();
  await scrollTo("bottom");
  await scrollTo("top");
  await asked(3);
  await press("Prepend");
  await page.getByText("Message 0", { exact: true }).waitFor();
  await scrollTo("bottom");
  await scrollTo("top");
  await page.waitForTimeout(300);
  await asked(3);
  await page.close();
}, 45_000);

it("announces a new message and not the history added above", async () => {
  const { page, press } = await open();
  await page.getByRole("log", { name: "History" }).evaluate((log) => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver((records) => {
      const live = log.getAttribute("aria-live");
      for (const { addedNodes } of records)
        for (const node of addedNodes)
          if (node instanceof HTMLElement && node.tagName === "ARTICLE")
            heard.push(`${live ?? ""}: ${node.textContent}`);
    }).observe(log, { childList: true, subtree: true });
  });
  const heard = () =>
    page.evaluate(() => (window as unknown as { heard: string[] }).heard);
  await press("Prepend");
  await page.getByText("Message 10", { exact: true }).waitFor();
  const history = await heard();
  assert.equal(history.length, 10);
  assert.isTrue(history.every((line) => line.startsWith("off: ")));
  await page.locator('[aria-label="History"][aria-live="polite"]').waitFor();
  await press("Append");
  await page.getByText("Message 40", { exact: true }).waitFor();
  assert.include((await heard()).at(-1), "polite: ");
  await page.close();
}, 45_000);

it("reveals streamed text steadily while the log is busy, then all of it", async () => {
  const { page, press } = await open();
  await page.getByText("Nothing yet").waitFor();
  await press("Stream");
  const log = page.getByRole("log", { name: "Stream" });
  const streamed = page.getByTestId("streamed");
  await page.waitForFunction(
    () =>
      (document.querySelector('[data-testid="streamed"]')?.textContent.length ??
        0) > 20,
  );
  assert.equal(await log.getAttribute("aria-busy"), "true");
  assert.isBelow(((await streamed.textContent()) ?? "").length, 820);
  await press("Finish");
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="streamed"]')?.textContent.length ===
      820,
  );
  assert.isNull(await log.getAttribute("aria-busy"));
  await page.close();
}, 45_000);

it("shows streamed text at once under reduced motion", async () => {
  const { page, press } = await open({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.lengths = [];
    new MutationObserver(() => {
      const streamed = document.querySelector('[data-testid="streamed"]');
      if (streamed) window.lengths.push(streamed.textContent.length);
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  await press("Stream");
  await page.waitForFunction(() => window.lengths.at(-1) === 820, undefined, {
    timeout: 1000,
  });
  const partial = await page.evaluate(() =>
    window.lengths.filter((length) => length > 0 && length < 820),
  );
  assert.deepEqual(partial, []);
  await page.close();
}, 45_000);

it("opens the group and a call by keyboard, and keeps the call open in a closed group", async () => {
  const { page } = await open();
  const group = page.getByRole("button", {
    name: "Error: 2 tests failed bash vp test run 3 tool calls",
  });
  assert.equal(await group.getAttribute("aria-expanded"), "false");
  await group.focus();
  await page.keyboard.press("Enter");
  const header = page.getByRole("button", { name: "3 tool calls" }).first();
  assert.equal(await header.getAttribute("aria-expanded"), "true");
  assert.isTrue(await header.evaluate((e) => e === document.activeElement));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  const detail = page.getByText("Expected 200, got 401");
  await detail.waitFor();
  await header.click();
  await detail.waitFor({ state: "hidden" });
  await group.click();
  await detail.waitFor();
  await page.close();
}, 45_000);

it("follows the app's isExpanded, which can refuse a press", async () => {
  const { page, press } = await open();
  await page.getByRole("button", { name: /edit b\.ts/u }).click();
  const header = page.getByRole("button", { name: "Two edits" });
  await header.waitFor();
  await press("Lock");
  await header.click();
  await page.waitForTimeout(100);
  assert.equal(await header.getAttribute("aria-expanded"), "true");
  await page.close();
}, 45_000);

it("cuts a long target instead of widening the message on a phone", async () => {
  const { page } = await open({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  });
  await page.getByRole("button", { name: /vp test run/u }).tap();
  await page.getByRole("button", { name: "3 tool calls" }).first().waitFor();
  assert.isAtMost(
    await page.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await page.close();
}, 45_000);
