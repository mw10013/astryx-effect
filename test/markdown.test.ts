import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("markdown");

const open = async (options: BrowserContextOptions = {}) => {
  const page = await newPage(options);
  await page.route("**/square.svg", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="50"/>',
    }),
  );
  await page.goto("/");
  await page.getByRole("region", { name: "Readme" }).waitFor();
  return page;
};

const region = (page: Awaited<ReturnType<typeof open>>, name: string) =>
  page.getByRole("region", { name });

const WORDS = Array.from({ length: 400 }, (_, i) => `word${String(i)}`).join(
  " ",
);

describe("Markdown", () => {
  it("draws the document's structure for a screen reader", async () => {
    const page = await open();
    const readme = region(page, "Readme");
    const heading = readme.getByRole("heading", { level: 2, name: "Guide" });
    assert.strictEqual(await heading.getAttribute("id"), "guide");
    assert.deepStrictEqual(
      await readme
        .getByRole("heading", { level: 3 })
        .evaluateAll((nodes) => nodes.map(({ id }) => id)),
      ["setup", "setup-1"],
    );
    const tasks = readme.getByRole("list", { name: "Task list" });
    assert.isTrue(
      await tasks
        .getByRole("checkbox", { name: "Installed", exact: true })
        .isChecked(),
    );
    assert.isFalse(
      await tasks.getByRole("checkbox", { name: "Configured" }).isChecked(),
    );
    assert.strictEqual(
      await readme
        .getByRole("columnheader", { name: "Size" })
        .evaluate((cell) => getComputedStyle(cell).textAlign),
      "end",
    );
    const citation = readme.getByLabel("Citation 1: Notes");
    assert.strictEqual(await citation.getAttribute("role"), "doc-noteref");
  }, 60_000);

  it("makes only the table that scrolls a tab stop", async () => {
    const page = await open();
    const tables = region(page, "Readme").getByRole("group", { name: "Table" });
    await page.waitForFunction(
      (node) => node?.getAttribute("tabindex") === "0",
      await tables.nth(1).elementHandle(),
      { timeout: 2000 },
    );
    assert.deepStrictEqual(
      await tables.evaluateAll((nodes) =>
        nodes.map((node) => [
          node.tabIndex,
          node.querySelectorAll('th[scope="col"]').length,
          node.querySelectorAll("tbody td").length,
        ]),
      ),
      [
        [-1, 2, 2],
        [0, 24, 24],
      ],
    );
  }, 60_000);

  it("draws raw HTML and an unsafe link as text", async () => {
    const page = await open();
    const readme = region(page, "Readme");
    assert.include(await readme.textContent(), "<b>raw</b>");
    assert.strictEqual(await readme.locator("b").count(), 0);
    assert.strictEqual(await readme.locator("a[href^='java' i]").count(), 0);
  }, 60_000);

  it("fits an image to its container", async () => {
    const page = await open();
    const image = region(page, "Readme").getByRole("img", { name: "A square" });
    await image.evaluate((node: HTMLImageElement) => node.decode());
    const [width, container] = await image.evaluate((node) => [
      node.getBoundingClientRect().width,
      node.parentElement?.getBoundingClientRect().width,
    ]);
    assert.isAtMost(Math.abs((width ?? 0) - (container ?? 0)), 1);
  }, 60_000);

  it("sends a pressed link, and follows one the caller lets go", async () => {
    const page = await open();
    const readme = region(page, "Readme");
    await readme.getByRole("link", { name: "the site" }).click();
    await page.getByText("href=https://example.com", { exact: true }).waitFor();
    assert.strictEqual(page.context().pages().length, 1);
    await readme.getByRole("link", { name: "the setup" }).click();
    await page.waitForURL("**/#setup");
  }, 60_000);

  it("copies one block and marks only that one", async () => {
    const page = await open({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const readme = region(page, "Readme");
    await readme.getByRole("button", { name: "Copy code" }).nth(1).click();
    await readme.getByRole("button", { name: "Copied" }).waitFor();
    assert.strictEqual(
      await page.evaluate(() => navigator.clipboard.readText()),
      "second",
    );
    assert.strictEqual(
      await readme.getByRole("button", { name: "Copy code" }).count(),
      1,
    );
  }, 60_000);

  it("draws the caller's components, plugins and islands", async () => {
    const page = await open();
    const custom = region(page, "Custom");
    await custom.getByText("h1 custom: Custom").waitFor();
    assert.strictEqual(await custom.locator("kbd").textContent(), "code");
    assert.strictEqual(
      await custom.getByRole("link", { name: "a link" }).getAttribute("href"),
      "/go/x",
    );
    assert.strictEqual(
      await custom.getByRole("link", { name: "#42" }).getAttribute("href"),
      "/issues/42",
    );
    assert.strictEqual(await custom.locator("pre").textContent(), "diff|+ a");
    assert.strictEqual(await custom.locator("aside").textContent(), "quote");
    await custom.getByText("* * *").waitFor();
    await custom.getByText("note calm").waitFor();
    assert.strictEqual(
      await custom.locator("mark[title=loud]").textContent(),
      "line",
    );
  }, 60_000);

  it("draws every block's text in a line when inline", async () => {
    const page = await open();
    const inline = region(page, "Inline");
    assert.strictEqual(await inline.textContent(), "One two three");
    assert.strictEqual(await inline.locator("h1, li, div").count(), 0);
  }, 60_000);

  it("reveals a stream steadily and the rest when it ends", async () => {
    const page = await open();
    const stream = region(page, "Stream");
    await page.getByLabel("Source").fill(WORDS);
    await stream.getByText("word5 ", { exact: false }).first().waitFor();
    const early = (await stream.textContent())?.length ?? 0;
    assert.isAbove(early, 0);
    assert.isBelow(early, WORDS.length);
    assert.isTrue(
      await stream.evaluate((node) =>
        [...node.querySelectorAll("span")].some(
          (word) => Number(getComputedStyle(word).opacity) < 1,
        ),
      ),
    );
    await page.getByRole("button", { name: "Finish" }).click();
    await stream.getByText("word399").waitFor();
    assert.strictEqual(await stream.textContent(), WORDS);
    assert.strictEqual(await stream.locator("p span, [role] span").count(), 0);
  }, 60_000);

  it("settles a stream's words, and starts over when emptied", async () => {
    const page = await open();
    const stream = region(page, "Stream");
    await page.getByLabel("Source").fill("Some **bold** text");
    await stream.locator("strong", { hasText: "bold" }).waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector("[aria-label=Stream]")?.textContent ===
        "Some bold text",
    );
    await page.getByLabel("Source").fill("");
    await page.waitForFunction(
      () => document.querySelector("[aria-label=Stream]")?.textContent === "",
    );
    await page.getByLabel("Source").fill("Next");
    await stream.getByText("Next").waitFor();
  }, 60_000);

  it("shows a stream at once under reduced motion", async () => {
    const page = await open({ reducedMotion: "reduce" });
    await page.getByLabel("Source").fill(WORDS);
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(resolve);
          });
        }),
    );
    assert.strictEqual(await region(page, "Stream").textContent(), WORDS);
  }, 60_000);
});
