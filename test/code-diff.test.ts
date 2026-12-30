import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("code-diff");

it("folds large diffs until requested and keeps the toggle focused", async () => {
  const page = await newPage();
  await page.goto("/?large");
  const show = page.getByRole("button", { name: "Show full diff" });
  await show.waitFor();
  assert.equal(await show.getAttribute("aria-expanded"), "false");
  assert.equal(await page.getByRole("table").count(), 0);
  await show.press("Enter");
  const full = page.getByRole("table", { name: "Changes" });
  await full
    .getByRole("row")
    .filter({ hasText: "feature-2001=enabled" })
    .waitFor();
  const hide = page.getByRole("button", { name: "Hide full diff" });
  assert.equal(await hide.getAttribute("aria-expanded"), "true");
  assert.isTrue(await hide.evaluate((node) => node === document.activeElement));
  const file = page.getByRole("button", { name: "feature-flags.txt" });
  await file.press("Enter");
  await full.waitFor({ state: "hidden" });
  await file.press("Enter");
  await hide.waitFor();
  await hide.press("Space");
  await full.waitFor({ state: "detached" });
  assert.isTrue(await show.evaluate((node) => node === document.activeElement));
}, 60_000);

it("keeps two keyed pathless large diffs independent", async () => {
  const page = await newPage();
  await page.goto("/?keyed-siblings");
  const shows = page.getByRole("button", { name: "Show full diff" });
  await shows.nth(1).waitFor();
  await shows.first().press("Enter");
  await page.getByRole("button", { name: "Hide full diff" }).waitFor();
  assert.equal(await shows.count(), 1);
  assert.equal(await page.getByRole("table").count(), 1);
}, 60_000);

it("renders sibling pathless diffs without keys", async () => {
  const page = await newPage();
  await page.goto("/?siblings");
  await page.getByRole("table", { name: "Changes" }).nth(1).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Show full diff" }).count(),
    0,
  );
}, 60_000);

it("opens a large split diff that contains a review note", async () => {
  const page = await newPage();
  await page.goto("/?annotated");
  await page
    .getByRole("table", { name: "Original and changed code" })
    .getByText("Review note", { exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Hide full diff" })
      .getAttribute("aria-expanded"),
    "true",
  );
}, 60_000);

it("anchors a keyboard-selected review note to one version and collapses the file", async () => {
  const page = await newPage();
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "src/workerPolicy.ts" });
  await trigger.waitFor();
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  await page.getByRole("button", { name: "Old line 2" }).press("Enter");
  await page.getByText("Confirm the previous retry limit.").waitFor();
  const changed = page.getByRole("button", { name: "New line 2" });
  await changed.press("Enter");
  await page.getByText("Check the delay against the queue timeout.").waitFor();
  assert.equal(
    await page.getByText("Check the delay against the queue timeout.").count(),
    1,
  );
  await trigger.press("Space");
  await changed.waitFor({ state: "hidden" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await trigger.press("Enter");
  await changed.waitFor();
  await page.getByText("Check the delay against the queue timeout.").waitFor();
}, 60_000);
