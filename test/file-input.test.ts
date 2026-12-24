import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

/** Drags files named `names` over the zone, and drops them when `drop`. */
const drag = (page: Page, names: readonly string[], drop: boolean) =>
  page.evaluate(
    ({ names, drop }) => {
      const zone = document.querySelector(".astryx-file-input");
      if (zone === null) throw new Error("no drop zone");
      const data = new DataTransfer();
      for (const name of names) data.items.add(new File(["%PDF"], name));
      const fire = (type: string) =>
        zone.dispatchEvent(
          new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer: data,
          }),
        );
      fire("dragenter");
      fire("dragover");
      if (drop) fire("drop");
    },
    { names, drop },
  );

describe("FileInput", () => {
  it("picks on a click on its box, takes dropped files, shows them and clears them", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "file-input-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/file-input",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const zone = page.locator(".astryx-file-input").first();
      await zone.getByText("Choose files").waitFor();

      // A click on the box, not the hidden button, opens the picker.
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        zone.getByText("Choose files").click(),
      ]);
      assert.isTrue(chooser.isMultiple());
      await chooser.setFiles([
        {
          name: "a.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF"),
        },
        {
          name: "b.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF"),
        },
      ]);
      await zone.getByText("a.pdf, b.pdf").waitFor();
      assert.strictEqual(
        await page
          .getByRole("button", { name: "Documents, a.pdf, b.pdf" })
          .count(),
        1,
      );

      // The clear button empties the field and the picker stays shut.
      await page.getByRole("button", { name: "Clear Documents" }).click();
      await zone.getByText("Choose files").waitFor();
      assert.strictEqual(await page.locator("output").textContent(), "");
      assert.isTrue(
        await page
          .getByRole("button", { name: "Documents" })
          .evaluate((button) => button === document.activeElement),
      );

      // A drag over the zone shows the drop hint; a drop picks.
      await drag(page, ["c.pdf"], false);
      await zone.getByText("Drop files here").waitFor();
      assert.strictEqual(await zone.getAttribute("data-drag-over"), "");
      await drag(page, ["c.pdf"], true);
      await zone.getByText("c.pdf").waitFor();
      assert.isNull(await zone.getAttribute("data-drag-over"));

      // A file `accept` refuses marks the field invalid with the message.
      await drag(page, ["notes.txt"], true);
      await page.getByText("notes.txt is not an accepted file type").waitFor();
      assert.strictEqual(
        await page
          .getByRole("button", { name: "Documents, c.pdf" })
          .getAttribute("aria-invalid"),
        "true",
      );

      // A disabled field opens no picker on a click on its box.
      let opened = false;
      page.on("filechooser", () => {
        opened = true;
      });
      await page.getByText("Choose file", { exact: true }).click();
      await page.waitForTimeout(300);
      assert.isFalse(opened);
      assert.isTrue(
        await page.getByRole("button", { name: "Locked" }).isDisabled(),
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
