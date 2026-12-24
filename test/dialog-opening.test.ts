import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { build, preview, type PreviewServer } from "vite";

const KINDS = ["dialog", "alertdialog", "drawer"] as const;
type Kind = (typeof KINDS)[number];

describe.concurrent("Opening a dialog or drawer whose header has Close", () => {
  let server: PreviewServer;
  let browser: Browser;

  beforeAll(async () => {
    // Built once: a dev server sends every module again for each case's page.
    const root = path.join(import.meta.dirname, "dialog-client");
    const outDir = path.join(
      import.meta.dirname,
      "../node_modules/.vite/dialog-opening",
    );
    await build({
      configFile: false,
      root,
      logLevel: "silent",
      build: {
        outDir,
        emptyOutDir: true,
        minify: false,
        rolldownOptions: { input: path.join(root, "opening.html") },
      },
      // oxlint-disable-next-line typescript/no-unsafe-assignment -- StyleX types its Vite plugin as `any`
      plugins: [stylex.vite({ classNamePrefix: "app" })],
    });
    server = await preview({
      configFile: false,
      root,
      build: { outDir },
      preview: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
    });
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const openPage = async (kind: Kind, query = "") => {
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(
      `${server.resolvedUrls?.local[0] ?? ""}opening.html?kind=${kind}${query}`,
    );
    const dialog = page.getByRole(kind === "drawer" ? "dialog" : kind);
    const openByEnter = async () => {
      await page.getByRole("button", { name: "Rename", exact: true }).focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await page.waitForTimeout(400);
    };
    const tooltip = page
      .locator(".astryx-tooltip:visible")
      .filter({ hasText: "Close" });
    const pressEscape = async () => {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return {
        tooltip: await tooltip.isVisible(),
        dialog: await dialog.and(page.locator("[data-open]")).isVisible(),
      };
    };
    const focused = () =>
      page.evaluate(() => {
        const el = document.activeElement;
        return el?.tagName === "INPUT" ? "Name" : el?.textContent;
      });
    return { page, dialog, tooltip, openByEnter, pressEscape, focused };
  };

  it.each(KINDS)(
    "focuses a %s's title with no ring or tooltip, and one Escape closes it",
    async (kind) => {
      const { page, tooltip, openByEnter, pressEscape } = await openPage(kind);
      await openByEnter();
      const title = page.getByRole("heading", { name: "Rename folder" });
      assert.deepStrictEqual(
        {
          ...(await title.evaluate((el) => ({
            focused: el === document.activeElement,
            outline: getComputedStyle(el).outlineStyle,
          }))),
          tooltip: await tooltip.isVisible(),
        },
        { focused: true, outline: "none", tooltip: false },
      );
      assert.deepStrictEqual(await pressEscape(), {
        tooltip: false,
        dialog: false,
      });
    },
    60_000,
  );

  it.each(
    KINDS.flatMap((kind) => [[kind, "Tab"] as const, [kind, "hover"] as const]),
  )(
    "gives the first Escape in a %s to Close's tooltip from %s",
    async (kind, how) => {
      const { page, dialog, tooltip, openByEnter, pressEscape } =
        await openPage(kind);
      await openByEnter();
      const close = dialog.getByRole("button", { name: "Close", exact: true });
      await (how === "Tab" ? page.keyboard.press("Tab") : close.hover());
      await tooltip.waitFor();
      assert.deepStrictEqual(
        [await pressEscape(), await pressEscape()],
        [
          { tooltip: false, dialog: true },
          { tooltip: false, dialog: false },
        ],
      );
    },
    60_000,
  );

  it.each(
    KINDS.flatMap((kind) =>
      (["initialFocus", "hasAutoFocus", "child"] as const).map(
        (mark) => [kind, mark] as const,
      ),
    ),
  )(
    "leaves the opening focus in a %s to a field marked by %s",
    async (kind, mark) => {
      const { openByEnter, focused } = await openPage(kind, `&mark=${mark}`);
      await openByEnter();
      assert.strictEqual(await focused(), "Name");
    },
    60_000,
  );

  it.each(
    KINDS.flatMap(
      (kind) =>
        [
          [kind, ""],
          [kind, "&keepMounted"],
        ] as const,
    ),
  )(
    "follows a mark that comes and goes between openings of a %s%s",
    async (kind, query) => {
      const { page, dialog, openByEnter, pressEscape, focused } =
        await openPage(kind, query);
      const seen = [];
      for (const _ of [1, 2, 3]) {
        await openByEnter();
        seen.push(await focused());
        assert.isFalse((await pressEscape()).dialog);
        await dialog.waitFor({ state: "hidden" });
        await page
          .getByRole("button", { name: "Toggle mark", exact: true })
          .click();
      }
      assert.deepStrictEqual(seen, ["Rename folder", "Name", "Rename folder"]);
    },
    60_000,
  );

  it("draws no ring on an inline dialog, and one Escape closes it", async () => {
    const { dialog, tooltip, openByEnter, pressEscape } = await openPage(
      "dialog",
      "&inline",
    );
    await openByEnter();
    assert.strictEqual(
      await dialog.evaluate((el) => getComputedStyle(el).outlineStyle),
      "none",
    );
    assert.isFalse(await tooltip.isVisible());
    assert.isFalse((await pressEscape()).dialog);
  }, 60_000);
});
