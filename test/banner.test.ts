import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
const newPage = clientPages("banner");

it("opens and closes banner details by keyboard", async () => {
  const page = await newPage();
  await page.goto("/");
  const expand = page.getByRole("button", { name: "Expand" });
  const detail = page.getByText("notes.md");
  await expand.waitFor();
  assert.equal(await expand.getAttribute("aria-expanded"), "false");
  assert.equal(await detail.count(), 0);
  await expand.press("Enter");
  await detail.waitFor();
  const collapse = page.getByRole("button", { name: "Collapse" });
  assert.equal(await collapse.getAttribute("aria-expanded"), "true");
  assert.equal(
    await collapse.getAttribute("aria-controls"),
    await page.locator(".astryx-banner-content").getAttribute("id"),
  );
  await collapse.press("Space");
  await detail.waitFor({ state: "detached" });
  await page.close();
}, 45_000);

it("dismisses locally and notifies an app that can restore the banner", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Close notice" }).click();
  await page.getByText("Uploaded").waitFor({ state: "detached" });
  const dismiss = page.getByRole("button", {
    name: "Dismiss A new version is ready",
  });
  assert.equal(
    await dismiss.evaluate((button) => button.getAttribute("type")),
    "button",
  );
  await dismiss.press("Enter");
  const restore = page.getByRole("button", { name: "Show the banner" });
  await restore.waitFor();
  await page
    .locator("button:focus")
    .filter({ hasText: "Show the banner" })
    .waitFor();
  assert.equal(await dismiss.count(), 0);
  await restore.click();
  await dismiss.waitFor();
  await page.close();
}, 45_000);

it("reveals and hides the remaining metadata", async () => {
  const page = await newPage();
  await page.goto("/");
  const more = page.getByRole("button", { name: "Show more" });
  const admin = page.getByText("Admin");
  await more.waitFor();
  assert.equal(await admin.count(), 0);
  await more.press("Space");
  await admin.waitFor();
  const less = page.getByRole("button", { name: "Show less" });
  assert.equal(await less.getAttribute("aria-expanded"), "true");
  await less.click();
  await admin.waitFor({ state: "detached" });
  await page.close();
}, 45_000);

it("renders layout children as fallback content and shows a tooltip over clipped text", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByText("Teammates get access", { exact: false }).waitFor();
  await page.getByText("Preferred").waitFor();
  assert.equal(await page.getByText("Ignored").count(), 0);
  await page.getByText("The whole folder moves").first().hover();
  await page
    .locator(".astryx-tooltip")
    .filter({ hasText: "thirty days" })
    .waitFor();
  await page.close();
}, 45_000);

it("reports truncation after text changes at the same width", async () => {
  const page = await newPage();
  await page.goto("/");
  const read = page.getByRole("button", { name: "Read full note" });
  await read.waitFor();
  await page
    .getByText("Please check the updated", { exact: false })
    .evaluate((node) => {
      node.textContent = "Done";
    });
  await read.waitFor({ state: "detached" });
}, 45_000);
