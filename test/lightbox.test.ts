import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("lightbox");

it("expands a clipped caption in place and resets it on paging and reopening", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const more = button("more");
  const less = button("less");
  const caption = page.locator("[data-current] [data-lightbox-caption]");
  await button("A red dune").click();
  await more.waitFor();
  assert.equal(
    await more.getAttribute("aria-controls"),
    await caption.getAttribute("id"),
  );
  const photo = page.getByRole("img", { name: "A red dune" });
  const before = await photo.boundingBox();
  const height = () => caption.evaluate((node) => node.clientHeight);
  const clamped = await height();
  await more.press("Enter");
  await less.waitFor();
  assert.equal(await less.getAttribute("aria-expanded"), "true");
  assert.isAbove(await height(), clamped);
  assert.deepEqual(await photo.boundingBox(), before);
  await page.keyboard.press("Space");
  await more.waitFor();
  assert.isTrue(await more.evaluate((node) => node === document.activeElement));
  await more.click();
  await button("Previous").click();
  await caption.waitFor({ state: "detached" });
  await button("Previous").click();
  await caption.getByText("Dusk over the ridge").waitFor();
  assert.equal(await caption.getByRole("button").count(), 0);
  await button("Next").click();
  await button("Next").click();
  await page.locator('[data-lightbox-page="0"]').waitFor({ state: "detached" });
  await more.click();
  await button("Close").click();
  await button("A red dune").click();
  await more.waitFor();
  assert.equal(await more.getAttribute("aria-expanded"), "false");
}, 60_000);

it("remeasures the clamp after widening an expanded caption", async () => {
  const page = await newPage({
    reducedMotion: "reduce",
    viewport: { width: 320, height: 700 },
  });
  await page.goto("/");
  await page.addStyleTag({
    content: "[data-lightbox-caption] [id] { font-size: 10px !important }",
  });
  await page.getByRole("button", { name: "A red dune" }).click();
  const caption = page.locator("[data-current] [data-lightbox-caption]");
  await caption.getByRole("button", { name: "more" }).click();
  const less = caption.getByRole("button", { name: "less" });
  await less.waitFor();
  await page.setViewportSize({ width: 960, height: 700 });
  await page.waitForFunction(() => {
    const text = document.querySelector("[data-lightbox-caption] [id]");
    return text && text.clientWidth >= 590;
  });
  await less.click();
  await caption
    .getByRole("button")
    .waitFor({ state: "detached", timeout: 3000 });
}, 60_000);

it("reserves a column for less only while the expanded text scrolls", async () => {
  const page = await newPage({
    reducedMotion: "reduce",
    viewport: { width: 360, height: 800 },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "A red dune" }).click();
  const caption = page.locator("[data-current] [data-lightbox-caption]");
  const text = caption.locator("[id]");
  const padding = () =>
    text.evaluate((node) =>
      Number(getComputedStyle(node).paddingInlineEnd.replace("px", "")),
    );
  const more = caption.getByRole("button", { name: "more" });
  await more.waitFor();
  const normal = await padding();
  await more.click();
  const less = caption.getByRole("button", { name: "less" });
  await less.waitFor();
  assert.equal(await padding(), normal);
  assert.isTrue(
    await less.evaluate((button) => {
      const toggle = button.getBoundingClientRect();
      const range = document.createRange();
      const flow = document.querySelector("[data-lightbox-caption] [id] > div");
      const text = [...(flow?.childNodes ?? [])].find(
        (node) => node.nodeType === Node.TEXT_NODE,
      );
      if (!text) return false;
      range.selectNodeContents(text);
      const lines = [...range.getClientRects()];
      return (
        lines.some((line) => line.right > toggle.left) &&
        lines.every(
          (line) => line.bottom <= toggle.top || line.right <= toggle.left,
        )
      );
    }),
  );
  await page.setViewportSize({ width: 360, height: 120 });
  await page.waitForFunction(
    (normal) => {
      const text = document.querySelector("[data-lightbox-caption] [id]");
      return (
        text &&
        text.scrollHeight > text.clientHeight &&
        Number(getComputedStyle(text).paddingInlineEnd.replace("px", "")) >
          normal
      );
    },
    normal,
    { timeout: 3000 },
  );
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForFunction(
    (normal) => {
      const text = document.querySelector("[data-lightbox-caption] [id]");
      return (
        text &&
        Number(getComputedStyle(text).paddingInlineEnd.replace("px", "")) ===
          normal
      );
    },
    normal,
    { timeout: 3000 },
  );
}, 60_000);

it("pulls a fitted photo down to close, without taking a horizontal swipe", async () => {
  const page = await newPage({
    hasTouch: true,
    viewport: { width: 390, height: 800 },
    reducedMotion: "reduce",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "A green hill" }).click();
  const dialog = page.getByRole("dialog");
  const photo = dialog.getByRole("img");
  await photo.waitFor();
  const touch = await touchOf(page);
  const start = [195, 360] as const;
  const end = [195, 500] as const;
  const top = () => photo.evaluate((node) => node.getBoundingClientRect().top);
  const before = await top();
  await touch.down(start);
  await touch.move(start, end);
  assert.isAbove(await top(), before + 100);
  await touch.cancel();
  assert.closeTo(await top(), before, 1);
  await touch.drag(start, [195, 380]);
  assert.closeTo(await top(), before, 1);
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(...end, { steps: 5 });
  await page.mouse.up();
  assert.closeTo(await top(), before, 1);
  const zoom = dialog.getByRole("button", { name: "Zoom", exact: true });
  await zoom.focus();
  await page.keyboard.press("Enter");
  await page
    .locator('[aria-label="Zoom"][aria-pressed="true"]')
    .waitFor({ timeout: 3000 });
  await touch.drag(start, end);
  assert.equal(await zoom.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("0");
  await page
    .locator('[aria-label="Zoom"][aria-pressed="false"]')
    .waitFor({ timeout: 3000 });
  await touch.drag(start, [45, 410]);
  await dialog
    .getByRole("img", { name: "A red dune" })
    .waitFor({ timeout: 3000 });
  await touch.drag(start, end);
  await dialog.waitFor({ state: "detached", timeout: 3000 });
}, 60_000);

it("drags the adjacent photos together and slides the chosen page into place", async () => {
  const page = await newPage({
    hasTouch: true,
    viewport: { width: 390, height: 800 },
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "A green hill" }).click();
  const dialog = page.getByRole("dialog");
  const current = dialog.locator("[data-current]");
  const dune = dialog.locator('[data-lightbox-page="2"]');
  const left = () => dune.evaluate((node) => node.getBoundingClientRect().left);
  await current.waitFor();
  assert.equal(
    await dialog.locator("[inert][aria-hidden=true] img").count(),
    2,
  );
  const rest = await left();
  const touch = await touchOf(page);
  const start = [195, 360] as const;
  await touch.down(start);
  await touch.move(start, [45, 360]);
  assert.isBelow(await left(), rest - 100);
  assert.isBelow(await left(), 390);
  const right = await current.evaluate(
    (node) => node.getBoundingClientRect().right,
  );
  assert.closeTo((await left()) - right, 40, 1);
  await touch.up();
  await dialog.getByRole("img", { name: "A red dune" }).waitFor();
  assert.isTrue(
    await dune.evaluate((node) =>
      node
        .getAnimations()
        .some(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === "translate",
        ),
    ),
  );
  await dialog.evaluate(async (node) => {
    await Promise.all(
      node
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished),
    );
  });
  assert.closeTo(await left(), 0, 1);
  assert.equal(await dialog.locator("[data-lightbox-page]").count(), 2);
}, 60_000);

it("keeps the outgoing photo visible across two rapid advances", async () => {
  const page = await newPage({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.addStyleTag({
    content: "[data-lightbox-page] { transition-duration: 10s !important }",
  });
  await page.getByRole("button", { name: "A dark hill at dusk" }).click();
  const next = page.getByRole("button", { name: "Next", exact: true });
  const first = page.locator('[data-lightbox-page="0"]');
  await next.click();
  await first.evaluate((node) => {
    for (const animation of node.getAnimations()) animation.pause();
  });
  await next.click();
  await page.locator('[data-lightbox-page="2"][data-current]').waitFor();
  assert.isAbove(
    await first
      .locator("img")
      .evaluate((node) => node.getBoundingClientRect().right),
    0,
  );
  await page.locator("[data-lightbox-page]").evaluateAll((nodes) => {
    for (const node of nodes) {
      for (const animation of node.getAnimations()) animation.finish();
    }
  });
  await first.waitFor({ state: "detached" });
}, 60_000);

it("follows the gallery's rendered direction on every arrow press", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.getByRole("button", { name: "A green hill" }).click();
  const photo = (name: string) => page.getByRole("dialog", { name });
  await photo("A green hill").waitFor();
  await page
    .getByRole("button", { name: "Close", exact: true })
    .press("ArrowLeft");
  await photo("A red dune").waitFor();
  await page.keyboard.press("ArrowRight");
  await photo("A green hill").waitFor();
  await page.evaluate(() => {
    document.documentElement.dir = "ltr";
  });
  await page.keyboard.press("ArrowRight");
  await photo("A red dune").waitFor();
  await page.keyboard.press("ArrowLeft");
  await photo("A green hill").waitFor();
}, 60_000);
