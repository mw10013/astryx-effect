import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("file-input");

/** Drags files named `names` over the zone, and drops them when `drop`. */
const drag = (
  page: Page,
  names: readonly string[],
  drop: boolean,
  content = "%PDF",
) =>
  page.evaluate(
    ({ names, drop, content }) => {
      const zone = document.querySelector(".astryx-file-input button");
      if (zone === null) throw new Error("no drop zone");
      const data = new DataTransfer();
      for (const name of names)
        data.items.add(new File([content], name, { lastModified: 0 }));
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
    { names, drop, content },
  );

describe("FileInput", () => {
  it("submits the controlled files in a native multipart form", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByText("Choose files").waitFor();
    await drag(page, ["a.pdf", "b.pdf", "c.pdf"], true);
    await page.getByText("a.pdf, b.pdf").waitFor();
    const formFiles = () =>
      page.locator("#upload").evaluate(async (form: HTMLFormElement) => {
        const files = new FormData(form).getAll("attachments");
        return Promise.all(
          files.map(async (file) =>
            file instanceof File ? [file.name, await file.text()] : file,
          ),
        );
      });
    assert.deepEqual(await formFiles(), [
      ["a.pdf", "%PDF"],
      ["b.pdf", "%PDF"],
    ]);
    await drag(page, ["a.pdf", "b.pdf"], true, "%NEW");
    await page.getByRole("button", { name: "Reset" }).click();
    assert.deepEqual(await formFiles(), [
      ["a.pdf", "%NEW"],
      ["b.pdf", "%NEW"],
    ]);

    await page.getByRole("button", { name: "Clear Documents" }).click();
    await page.getByText("Choose files").waitFor();
    assert.deepEqual(await formFiles(), []);

    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: "Documents" }).click(),
    ]);
    await chooser.setFiles({
      name: "resume.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-resume"),
    });
    await page.getByRole("button", { name: "Documents, resume.pdf" }).waitFor();
    await page.route("**/upload", (route) =>
      route.fulfill({ body: "Received" }),
    );
    const [submitted] = await Promise.all([
      page.waitForRequest((request) => request.method() === "POST"),
      page.getByRole("button", { name: "Submit" }).click(),
    ]);
    assert.match(submitted.headers()["content-type"], /^multipart\/form-data/u);
    assert.include(
      submitted.postData() ?? "",
      'name="attachments"; filename="resume.pdf"',
    );
    assert.include(submitted.postData() ?? "", "%PDF-resume");
  }, 60_000);

  it("accepts a limited batch and rejects just the overflow", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByText("Choose files").waitFor();
    await drag(page, ["a.pdf", "b.pdf", "c.pdf"], true);
    await page.getByText("Too many files: c.pdf").waitFor();
    const trigger = page.getByRole("button", {
      name: "Documents, a.pdf, b.pdf",
    });
    assert.strictEqual(await trigger.getAttribute("aria-invalid"), "true");
    assert.strictEqual(
      await page.locator("output").textContent(),
      "a.pdf|b.pdf",
    );
    await page.close();
  }, 60_000);

  it("picks on a click on its box, takes dropped files, shows them and clears them with focus back on the box", async () => {
    const page = await newPage();
    await page.goto("/");
    const zone = page.locator(".astryx-file-input").first();
    await zone.getByText("Choose files").waitFor();
    const region = zone.getByRole("status");
    assert.equal(await region.textContent(), "");

    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      zone.click({ position: { x: 4, y: 4 } }),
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
    await region.getByText("2 files selected", { exact: true }).waitFor();
    await region.evaluate((node) => {
      new MutationObserver(() => {
        if (node.textContent === "") node.dataset.reannounced = "";
      }).observe(node, { childList: true });
    });
    await drag(page, ["d.pdf", "e.pdf"], true);
    await region
      .and(page.locator("[data-reannounced]"))
      .getByText("2 files selected", { exact: true })
      .waitFor();
    await page.getByRole("button", { name: "Start upload" }).click();
    await region.getByText("Loading", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Finish upload" }).click();
    await region
      .getByText("Loading", { exact: true })
      .waitFor({ state: "hidden" });
    assert.strictEqual(
      await page
        .getByRole("button", { name: "Documents, d.pdf, e.pdf" })
        .count(),
      1,
    );

    await page.getByRole("button", { name: "Clear Documents" }).click();
    await zone.getByText("Choose files").waitFor();
    await page.waitForFunction(
      () =>
        document.activeElement?.matches(".astryx-file-input button") === true,
      undefined,
      { timeout: 2000 },
    );
    assert.strictEqual(await page.locator("output").textContent(), "");

    // A drag over the zone shows the drop hint; a drop picks.
    await drag(page, ["c.pdf"], false);
    await zone.getByText("Drop files here").waitFor();
    await drag(page, ["c.pdf"], true);
    await zone.getByText("c.pdf", { exact: true }).waitFor();
    await region.getByText("1 file selected: c.pdf", { exact: true }).waitFor();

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
    await page.getByText("Choose file", { exact: true }).click({ force: true });
    await page.waitForTimeout(300);
    assert.isFalse(opened);
  }, 60_000);
});
