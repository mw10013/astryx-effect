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

it("limits a long swipe to one item and still pages by view with the buttons", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?pages=item");
  const row = page.getByRole("group", { name: "Release milestones" });
  const next = page.getByRole("button", { name: "Next slides" });
  await next.waitFor();
  const stride = await row.evaluate((node) => {
    const pointer = (type: string, clientX: number) =>
      node.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          isPrimary: true,
          pointerType: "touch",
          clientX,
          bubbles: true,
        }),
      );
    pointer("pointerdown", 290);
    pointer("pointermove", 270);
    pointer("pointermove", 20);
    pointer("pointerup", 20);
    return (
      node.children[1].getBoundingClientRect().left -
      node.children[0].getBoundingClientRect().left
    );
  });
  await page.getByRole("button", { name: "Previous slides" }).waitFor();
  assert.equal(await row.evaluate((node) => node.scrollLeft), stride);
  await next.click();
  await page.waitForFunction(
    (expected) =>
      document.querySelector('[role="group"]')?.scrollLeft === expected,
    stride * 3,
  );
}, 60_000);

it("snaps a horizontal trackpad swipe to one view in RTL", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?pages=view&rtl");
  await page.getByRole("button", { name: "Next slides" }).waitFor();
  const row = page.getByRole("group", { name: "Release milestones" });
  await row.evaluate((node) =>
    node.dispatchEvent(
      new WheelEvent("wheel", {
        deltaX: -525,
        bubbles: true,
        cancelable: true,
      }),
    ),
  );
  await page.waitForFunction(() => {
    const row = document.querySelector('[role="group"]');
    return (
      row &&
      Math.abs(
        row.children[3].getBoundingClientRect().right -
          row.getBoundingClientRect().right,
      ) < 1
    );
  });
}, 60_000);

it("advances a short fast trackpad flick and folds the final sliver into the last page", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/?pages=item");
  await page.getByRole("button", { name: "Next slides" }).waitFor();
  const row = page.getByRole("group", { name: "Release milestones" });
  await row.evaluate((node) => {
    const stride =
      node.children[1].getBoundingClientRect().left -
      node.children[0].getBoundingClientRect().left;
    node.style.width = `${String(stride * 3 - 20)}px`;
    node.scrollTo({ left: stride * 5, behavior: "instant" });
    for (const timeStamp of [10, 20, 30]) {
      const event = new WheelEvent("wheel", {
        deltaX: 10,
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, "timeStamp", { value: timeStamp });
      node.dispatchEvent(event);
    }
  });
  await page.waitForFunction(() => {
    const row = document.querySelector('[role="group"]');
    return row && row.scrollWidth - row.clientWidth - row.scrollLeft <= 1;
  });
}, 60_000);
