import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("carousel");

it("keeps paging buttons above positioned slide content without edge fades", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?stacking");
  await page.getByRole("button", { name: "Next slides" }).click();
  await page.getByRole("button", { name: "Previous slides" }).waitFor();
}, 60_000);

it("remeasures the scroller when a gap change creates overflow", async () => {
  const page = await newPage();
  await page.goto("/?gap");
  const viewport = page.getByRole("group", { name: "Release milestones" });
  await viewport.waitFor();
  assert.equal(await viewport.getAttribute("tabindex"), "-1");
  await viewport.evaluate((node) => {
    node.style.columnGap = "32px";
  });
  await page.getByRole("button", { name: "Next slides" }).waitFor();
  assert.equal(await viewport.getAttribute("tabindex"), "0");
}, 60_000);

it("pages through the slides and keeps keyboard focus at the end", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  const region = page.getByRole("region", { name: "Release milestones" });
  const next = region.getByRole("button", { name: "Next slides" });
  const previous = region.getByRole("button", { name: "Previous slides" });
  const viewport = region.getByRole("group", { name: "Release milestones" });
  await next.waitFor();
  assert.equal(await viewport.getAttribute("tabindex"), "0");
  assert.equal(
    await region.getByRole("group", { name: "Slide 4 of 4" }).count(),
    1,
  );
  assert.equal(await previous.count(), 0);
  await next.press("Enter");
  await previous.waitFor();
  await next.press("Enter");
  await viewport.evaluate((scroller) => {
    scroller.scrollTo({ left: scroller.scrollWidth, behavior: "instant" });
  });
  await next.and(page.locator('[aria-disabled="true"]')).waitFor();
  assert.isTrue(
    await next.evaluate((element) => element === document.activeElement),
  );
  await previous.click();
  await next.and(page.locator(':not([aria-disabled="true"])')).waitFor();
  assert.equal(await page.locator("form[data-submitted]").count(), 0);
}, 60_000);

it("wraps backward in a right-to-left strip and removes tab stops when it fits", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?loop&rtl");
  await page.getByRole("button", { name: "Previous slides" }).click();
  await page.waitForFunction(() => {
    const viewport = document.querySelector(
      '[aria-label="Release milestones"][role="group"]',
    );
    return viewport !== null && viewport.scrollLeft < -100;
  });
  await page.goto("/?fits");
  const region = page.getByRole("region", { name: "Release milestones" });
  await region.getByRole("group", { name: "Slide 1 of 1" }).waitFor();
  assert.equal(await region.getByRole("button").count(), 0);
  assert.equal(
    await region
      .getByRole("group", { name: "Release milestones" })
      .getAttribute("tabindex"),
    "-1",
  );
}, 60_000);
