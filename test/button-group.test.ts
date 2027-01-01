import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("button-group");

describe("ButtonGroup", () => {
  it("takes one tab stop, moves with the arrow keys and holds a menu's trigger", async () => {
    const page = await newPage();
    await page.goto("/");
    const focused = () =>
      page.evaluate(
        () =>
          document.activeElement?.getAttribute("aria-label") ??
          document.activeElement?.textContent,
      );
    const log = page.locator("output");
    await page.getByRole("toolbar", { name: "Save" }).waitFor();

    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(), "Save");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.activeElement?.textContent === "Undo",
    );
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-label") === "More",
    );
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Save a copy" }).click();
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "save, copy",
    );
    assert.strictEqual(await log.textContent(), "save, copy");

    await page.getByRole("button", { name: "More" }).focus();
    await page.keyboard.press("Tab");
    assert.strictEqual(await focused(), "After");
  }, 60_000);

  it("keeps a menu shut while the group is disabled", async () => {
    const page = await newPage();
    await page.goto("/");
    const more = page.getByRole("button", { name: "More" });
    const item = page.getByRole("menuitem", { name: "Save a copy" });
    await more.press("Enter");
    await item.waitFor();
    await page.keyboard.press("Escape");
    await item.waitFor({ state: "hidden" });

    await page.getByRole("button", { name: "Disable" }).click();
    await page.locator('[aria-label="More"][aria-disabled="true"]').waitFor();
    await more.press("Enter");
    await page.waitForTimeout(200);
    assert.strictEqual(await item.isVisible(), false);
    await more.click({ force: true });
    await page.waitForTimeout(200);
    assert.strictEqual(await item.isVisible(), false);
  }, 60_000);

  it("rounds its two ends alone, a menu's trigger among them", async () => {
    const page = await newPage();
    await page.goto("/");
    const isRounded = (name: string) =>
      page.getByRole("button", { name, exact: true }).evaluate((button) => {
        const { borderTopLeftRadius, borderTopRightRadius } =
          getComputedStyle(button);
        return [borderTopLeftRadius, borderTopRightRadius].map(
          (radius) => radius !== "0px",
        );
      });
    assert.deepStrictEqual(await isRounded("Save"), [true, false]);
    assert.deepStrictEqual(await isRounded("Undo"), [false, false]);
    assert.deepStrictEqual(await isRounded("More"), [false, true]);
  }, 60_000);
});

it("moves focus through grouped links, then tabs to a token", async () => {
  const page = await newPage();
  await page.goto("/");
  const preview = page.getByRole("link", { name: "Preview File Explorer" });
  const full = page.getByRole("link", {
    name: "Open File Explorer in a new tab",
  });
  await preview.press("ArrowRight");
  await page.locator('a[href="/templates/file-explorer/full"]:focus').waitFor();
  assert.equal(await full.getAttribute("rel"), "noopener");
  assert.equal(await full.getAttribute("target"), "_blank");
  await page.keyboard.press("Tab");
  await page.locator('a[href="/templates/kanban-board"]:focus').waitFor();
  await page.keyboard.press("Tab");
  await page.locator('a[aria-disabled="true"]:focus').waitFor();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Remove Roadmap" }).click();
  await page.locator("output").filter({ hasText: "removed" }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.close();
}, 45_000);

it("keeps edge taps on adjacent standalone icon buttons", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const box = await page
    .getByRole("button", { name: "Add", exact: true })
    .boundingBox();
  assert.isNotNull(box);
  const edge = box.x + box.width;
  const y = box.y + box.height / 2;
  await page.touchscreen.tap(edge - 2, y);
  await page.touchscreen.tap(edge + 2, y);
  assert.strictEqual(
    await page.locator("output").textContent(),
    "add, subtract",
  );
}, 60_000);

it("gives a slow click to the button whose edge was tapped", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const box = await page
    .getByRole("button", { name: "Add", exact: true })
    .boundingBox();
  assert.isNotNull(box);
  const hit = await page.evaluate(
    async ({ x, y }) => {
      const at = () => document.elementFromPoint(x, y);
      const label = () => at()?.closest("button")?.ariaLabel;
      const before = label();
      const target = at();
      for (const type of ["pointerdown", "pointerup"])
        target?.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            clientX: x,
            clientY: y,
            isPrimary: true,
            pointerId: 1,
            pointerType: "touch",
          }),
        );
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      const clicked = label();
      at()?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return { before, clicked, after: label() };
    },
    { x: box.x + box.width - 2, y: box.y + box.height / 2 },
  );
  assert.deepStrictEqual(hit, {
    before: "Subtract",
    clicked: "Add",
    after: "Subtract",
  });
  await page.close();
}, 60_000);

it("paints a touch on the extended icon target and leaves activation to the button", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add", exact: true });
  const box = await add.boundingBox();
  assert.isNotNull(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2 - 20;
  assert.isBelow(y, box.y);
  const hit = () =>
    add.evaluate(
      (button, point) =>
        button.contains(document.elementFromPoint(point.x, point.y)),
      { x, y },
    );
  assert.isTrue(await hit());
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  assert.strictEqual(
    await add.evaluate(
      (button) => getComputedStyle(button, "::before").opacity,
    ),
    "1",
  );
  await client.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  assert.isNull(await add.getAttribute("data-astryx-press"));
  assert.strictEqual(await page.locator("output").textContent(), "");
  await page.touchscreen.tap(x, y);
  await page.locator("output").filter({ hasText: /^add$/u }).waitFor();
  await page.getByRole("button", { name: "Disable", exact: true }).click();
  assert.isFalse(await hit());
}, 60_000);

it("lets a drag starting on a button scroll without pressing it", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await add.evaluate(() => {
    document.body.style.minHeight = "200vh";
    document.body.style.paddingTop = "200px";
  });
  const box = await add.boundingBox();
  assert.isNotNull(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (const dy of [30, 60, 90])
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - dy }],
    });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForFunction(() => window.scrollY > 0);
  assert.isNull(await add.getAttribute("data-astryx-press"));
  assert.strictEqual(await page.locator("output").textContent(), "");
}, 60_000);

it("delays a scrollable press, flashes a tap and cancels on scroll", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await add.evaluate(() => {
    document.body.style.minHeight = "200vh";
    document.body.style.paddingTop = "200px";
  });
  const box = await add.boundingBox();
  assert.isNotNull(box);
  const client = await page.context().newCDPSession(page);
  const down = () =>
    client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
  const end = (type: "touchEnd" | "touchCancel") =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: [] });
  const paint = () => add.evaluate((node) => node.dataset.astryxPress ?? null);
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await down();
  await page.clock.runFor(149);
  assert.isNull(await paint());
  await page.clock.runFor(1);
  assert.strictEqual(await paint(), "on");
  await end("touchEnd");
  assert.isNull(await paint());
  await down();
  await end("touchEnd");
  assert.strictEqual(await paint(), "on");
  await page.clock.runFor(100);
  assert.isNull(await paint());
  await down();
  await page.evaluate(() => document.dispatchEvent(new Event("scroll")));
  await page.clock.runFor(150);
  assert.isNull(await paint());
  await end("touchCancel");
}, 60_000);

it("suppresses a tap stopping touch scroll for 150ms", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.evaluate(() => {
    document.body.style.minHeight = "200vh";
  });
  await page.touchscreen.tap(600, 500);
  await page.evaluate(() => document.dispatchEvent(new Event("scroll")));
  await page.clock.runFor(149);
  await add.tap();
  assert.isNull(await add.getAttribute("data-astryx-press"));
  await page.clock.runFor(1);
  await add.tap();
  assert.strictEqual(await add.getAttribute("data-astryx-press"), "on");
  assert.strictEqual(await page.locator("output").textContent(), "add, add");
}, 60_000);

it("retires an edge tap flash before a direct press on its neighbor", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await add.evaluate(() => {
    document.body.style.minHeight = "200vh";
  });
  const box = await add.boundingBox();
  assert.isNotNull(box);
  const y = box.y + box.height / 2;
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.touchscreen.tap(box.x + box.width - 2, y);
  assert.strictEqual(await add.getAttribute("data-astryx-press"), "on");
  await page.evaluate(() => {
    document.body.style.minHeight = "";
  });
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y }],
  });
  await page.clock.runFor(100);
  assert.strictEqual(await add.getAttribute("data-astryx-press"), "on");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.strictEqual(await page.locator("output").textContent(), "add, add");
}, 60_000);

it("restores the overlapping touch area for a tap after a clickless long press", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const box = await page
    .getByRole("button", { name: "Add", exact: true })
    .boundingBox();
  assert.isNotNull(box);
  const edge = box.x + box.width;
  await page.evaluate(
    async ({ x, y }) => {
      const target = document.elementFromPoint(x, y);
      const touch = (type: string) =>
        target?.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            clientX: x,
            clientY: y,
            isPrimary: true,
            pointerId: 1,
            pointerType: "touch",
          }),
        );
      touch("pointerdown");
      await new Promise((resolve) => {
        setTimeout(resolve, 550);
      });
      touch("pointerup");
    },
    { x: edge - 2, y: box.y + box.height / 2 },
  );
  await page.touchscreen.tap(edge + 2, box.y - 2);
  assert.strictEqual(await page.locator("output").textContent(), "subtract");
}, 60_000);
