import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("code-block");

it("updates the mounted live region after copying code", async () => {
  const page = await newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await page.goto("/?copy");
  const copy = page.getByRole("button", { name: "Copy code" });
  await copy.waitFor();
  const region = page.locator(".astryx-code-block").getByRole("status");
  assert.equal(await region.textContent(), "");
  await copy.click();
  await region.getByText("Copied", { exact: true }).waitFor();
  await region.evaluate((node) => {
    new MutationObserver(() => {
      if (node.textContent === "") node.dataset.reannounced = "";
    }).observe(node, { childList: true });
  });
  await page.getByRole("button", { name: "Copied", exact: true }).click();
  await page
    .locator("[data-reannounced]")
    .getByText("Copied", { exact: true })
    .waitFor();
}, 60_000);

it("hydrates from spans and updates only its own ranges while other code stays highlighted", async () => {
  const page = await newPage();
  await page.goto("/?hydrate-ranges");
  const keywords = async (expected: readonly string[]) =>
    page.waitForFunction((expected) => {
      const ranges = CSS.highlights.get("astryx-code-keyword");
      const tokens = Array.from(ranges ?? [], (range) =>
        range instanceof Range ? range.cloneContents().textContent : null,
      );
      return (
        tokens.length === expected.length &&
        expected.every((token) => tokens.includes(token))
      );
    }, expected);

  await keywords(["const", "return"]);
  assert.equal(
    await page.locator("#mounted").getAttribute("data-served-spans"),
    "2",
  );
  const code = page.locator('[data-demo="first"] code');
  assert.strictEqual(await code.textContent(), "const alpha = 1;");
  assert.equal(await code.locator(".astryx-token-keyword").count(), 0);
  assert.strictEqual(
    await code.evaluate(
      (node) =>
        getComputedStyle(node, "::highlight(astryx-code-keyword)").color,
    ),
    "rgb(1, 2, 3)",
  );
  await page.getByRole("button", { name: "Change source" }).click();
  await keywords(["let", "return"]);
  await page.getByRole("button", { name: "Remove first" }).click();
  await keywords(["return"]);
}, 60_000);

it("colors custom ranges and releases their rules on source change", async () => {
  const page = await newPage();
  await page.goto("/?custom-ranges");
  const name = "astryx-code-word.special";
  await page.waitForFunction((name) => CSS.highlights.has(name), name);
  const code = page.locator('[data-demo="first"] code');
  const color = () =>
    code.evaluate((node, name) => {
      node.style.setProperty("--color-syntax-word.special", "rgb(4, 5, 6)");
      return getComputedStyle(node, `::highlight(${CSS.escape(name)})`).color;
    }, name);
  assert.equal(await color(), "rgb(4, 5, 6)");
  await page.getByRole("button", { name: "Change source" }).click();
  await page.waitForFunction((name) => !CSS.highlights.has(name), name);
  assert.notEqual(await color(), "rgb(4, 5, 6)");
}, 60_000);

it("falls back to token spans if Custom Highlight is unavailable", async () => {
  const page = await newPage();
  await page.addInitScript(() => {
    Object.defineProperty(window, "Highlight", { value: undefined });
  });
  await page.goto("/?ranges");
  await page.locator('[data-demo="first"] .astryx-token-keyword').waitFor();
  await page.locator('[data-demo="second"] .astryx-token-keyword').waitFor();
}, 60_000);

it("uses span highlighting in an iframe without its own Highlight constructor", async () => {
  const page = await newPage();
  await page.goto("/?iframe-ranges");
  const frame = page.frameLocator("iframe");
  const token = frame.locator('[data-demo="first"] .astryx-token-keyword');
  await token.getByText("const", { exact: true }).waitFor();
  const code = frame.locator('[data-demo="first"] code');
  assert.equal(await code.textContent(), "const alpha = 1;");
  await frame.getByRole("button", { name: "Change source" }).click();
  await token.getByText("let", { exact: true }).waitFor();
  assert.equal(await code.textContent(), "let alpha = 1;");
  assert.equal(await token.count(), 1);
}, 60_000);

it("keeps auto mode on spans in embedded WebKit", async () => {
  const page = await newPage({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
  });
  await page.goto("/?ranges");
  await page.locator('[data-demo="second"] .astryx-token-keyword').waitFor();
  await page.locator('[data-demo="first"] [data-code-text]').first().waitFor();
}, 60_000);

it("applies asynchronously tokenized ranges through the last chunk of a long block", async () => {
  const page = await newPage();
  await page.goto("/?long-ranges");
  await page.waitForFunction(() => {
    const keywords = CSS.highlights.get("astryx-code-keyword");
    return keywords?.size === 110;
  });
  const end = page.locator('[data-line="110"] [data-code-text]');
  assert.include(await end.textContent(), "const release110");
  assert.equal(await end.locator(".astryx-token-keyword").count(), 0);
}, 60_000);

it("only adds a disclosure above the threshold and keeps long lines in chunks", async () => {
  const page = await newPage();
  await page.goto("/");
  const disclosures = page.getByRole("button", { name: "Release log" });
  const trigger = disclosures.first();
  await trigger.waitFor();
  assert.equal(await page.getByRole("button", { name: "Summary" }).count(), 0);
  const id = await trigger.getAttribute("aria-controls");
  assert.isNotNull(id);
  const group = page.locator(`[id="${id}"]`);
  assert.equal(await group.locator("code > div").count(), 6);
  assert.equal(await group.locator("[data-line]").count(), 110);
  assert.isAbove(await group.evaluate((element) => element.scrollWidth), 1000);
  await group.locator('[data-line="1"] .astryx-token-keyword').waitFor();
  await trigger.press("Space");
  await group.waitFor({ state: "hidden" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.equal(await disclosures.nth(1).getAttribute("aria-expanded"), "true");
  await trigger.press("Enter");
  await group.waitFor();
  await group.locator('[data-line="110"]').scrollIntoViewIfNeeded();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
}, 60_000);
