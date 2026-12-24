import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";

describe("NumberInput, TextInput, TextArea and InputGroup", () => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "text-fields-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/text-fields",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  const open = async () => {
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    const field = (name: string) =>
      page.getByRole("textbox", { name, exact: true });
    await field("Seats").waitFor();
    return { page, field };
  };

  it("submits what the user typed and stepped, and no disabled field", async () => {
    const { page, field } = await open();
    const save = page.getByRole("button", { name: "Save", exact: true });
    await save.click();
    assert.isTrue(
      await field("Name Required").evaluate((name) => name.matches(":focus")),
      "the browser asks for the required name",
    );

    await field("Name Required").pressSequentially("Ada");
    await field("Notes").pressSequentially("Window seat");
    await field("Seats").press("ArrowUp");
    await page
      .getByRole("button", { name: "Increment Seats", exact: true })
      .click();
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLInputElement>("[name=seats]")?.value === "3",
    );

    for (const name of [
      "Locked name",
      "Locked notes",
      "Locked seats",
      "Locked group Code",
    ]) {
      assert.isTrue(await field(name).isDisabled(), name);
    }
    await save.click();
    await page.waitForURL(/\?/u);
    assert.deepStrictEqual(
      Object.fromEntries(new URL(page.url()).searchParams),
      { name: "Ada", notes: "Window seat", seats: "3" },
    );
    await page.close();
  });

  it.each([
    ["name", "Name"],
    ["notes", "Notes"],
    ["seats", "Seats"],
  ])("opens a dialog on its %s field with autofocus", async (key, label) => {
    const { page } = await open();
    await page.getByRole("button", { name: `Edit ${key}` }).click();
    const field = page
      .getByRole("dialog")
      .getByRole("textbox", { name: label, exact: true });
    await field.waitFor();
    await page.waitForFunction(
      (id) => document.activeElement?.id === id,
      await field.getAttribute("id"),
      { timeout: 2000 },
    );
    await page.close();
  });
});
