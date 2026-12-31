import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("sortable");

const handle = (page: Page, name: string) =>
  page.getByRole("button", { name: `Reorder ${name}`, exact: true });

const centerOf = async (locator: ReturnType<Page["locator"]>) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const waitForText = (page: Page, selector: string, text: string) =>
  page.waitForFunction(
    ([at, expected]) => document.querySelector(at)?.textContent === expected,
    [selector, text] as const,
  );

const pressHandle = async (page: Page, name: string, keys: string[]) => {
  await handle(page, name).focus();
  for (const key of ["Enter", ...keys]) await page.keyboard.press(key);
};

const waitForOpacity = (page: Page, name: string, opacity: string) =>
  page.waitForFunction(
    ([label, expected]) => {
      const button = document.querySelector(`[aria-label="Reorder ${label}"]`);
      return button !== null && getComputedStyle(button).opacity === expected;
    },
    [name, opacity] as const,
    { timeout: 5000 },
  );

describe("the handle that shows on hover", () => {
  for (const [list, first, second] of [
    ["SortableList", "Apple", "Banana"],
    ["SortableGroup", "Write", "Test"],
  ] as const) {
    it(`shows for the row under the pointer or with focus: ${list}`, async () => {
      const page = await newPage();
      await page.goto("/#adaptive");
      await waitForOpacity(page, first, "0");
      await page.getByText(first, { exact: true }).hover();
      await waitForOpacity(page, first, "1");
      await waitForOpacity(page, second, "0");
      await page.mouse.move(0, 0);
      await waitForOpacity(page, first, "0");

      await handle(page, first).focus();
      await waitForOpacity(page, first, "1");
      await page.keyboard.press("Tab");
      await waitForOpacity(page, first, "0");
    }, 60_000);
  }

  it("shows for every row under a finger, inside the list", async () => {
    const page = await newPage({ hasTouch: true, isMobile: true });
    await page.goto("/#adaptive");
    await waitForOpacity(page, "Apple", "1");
    await waitForOpacity(page, "Test", "1");
    const list = await page.getByRole("list", { name: "Fruit" }).boundingBox();
    const grip = await handle(page, "Apple").boundingBox();
    assert.isNotNull(list);
    assert.isNotNull(grip);
    assert.isAtMost(grip.x + grip.width, list.x + list.width);
  }, 60_000);

  it("shows on the copy that follows the pointer", async () => {
    const page = await newPage();
    await page.goto("/#adaptive");
    const { x, y } = await centerOf(page.getByText("Apple", { exact: true }));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 60, { steps: 5 });
    const grip = page.locator("[popover][inert] [aria-label='Reorder Apple']");
    await grip.waitFor();
    assert.strictEqual(
      await grip.evaluate((node) => getComputedStyle(node).opacity),
      "1",
    );
  }, 60_000);
});

describe("SortableList", () => {
  it("reorders by dragging a row and by its handle's keys", async () => {
    const page = await newPage();
    await page.goto("/");
    const from = await centerOf(page.getByText("Apple", { exact: true }));
    const to = await centerOf(handle(page, "Cherry"));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, to.y + 4, { steps: 5 });
    await page.locator("[popover][inert]", { hasText: "Apple" }).waitFor();
    assert.strictEqual(
      await page.getByRole("button", { name: "Move up" }).count(),
      0,
    );
    const line = await page
      .locator('[data-drop-position="after"]')
      .evaluate((row) => {
        const { backgroundColor, display, height } = getComputedStyle(
          row,
          "::after",
        );
        return { text: row.textContent, display, height, backgroundColor };
      });
    assert.include(line.text, "Cherry");
    assert.strictEqual(line.display, "block");
    assert.strictEqual(line.height, "2px");
    assert.notStrictEqual(line.backgroundColor, "rgba(0, 0, 0, 0)");
    const preview = await centerOf(page.locator("[popover][inert]"));
    await page.mouse.up();
    await waitForText(page, "#fruit", "Banana, Cherry, Apple");
    const landed = await centerOf(handle(page, "Apple"));
    assert.isBelow(Math.abs(landed.y - preview.y), Math.abs(to.y - from.y) / 2);
    await page
      .locator('[data-sortable-item="Banana"][style*="translate"]')
      .waitFor({ timeout: 2000 });

    await pressHandle(page, "Apple", ["ArrowUp"]);
    await page
      .getByRole("status")
      .filter({ hasText: "Apple, position 2 of 3" })
      .waitFor();
    await page.keyboard.press("Enter");
    await waitForText(page, "#fruit", "Banana, Apple, Cherry");
  }, 60_000);
});

describe("drop motion", () => {
  for (const [name, key, sibling, output, order] of [
    ["Apple", "ArrowDown", "Banana", "#fruit", "Banana, Apple, Cherry"],
    ["Write", "ArrowRight", "Test", "#lists", "Test | Write"],
  ] as const) {
    it(`glides ${name} and the displaced row, then clears their offsets`, async () => {
      const page = await newPage();
      await page.goto("/");
      await pressHandle(page, name, [key, "Enter"]);
      await waitForText(page, output, order);
      await page.waitForFunction(
        ([first, second]) =>
          [first, second].every((id) => {
            const row = document.querySelector<HTMLElement>(
              `[data-sortable-item="${id}"]`,
            );
            return row && row.style.translate !== "";
          }),
        [name, sibling],
        { timeout: 2000 },
      );
      await page.waitForFunction(
        () =>
          !document.querySelector('[data-sortable-item][style*="translate"]'),
      );
      assert.isTrue(
        await handle(page, name).evaluate((el) => el.matches(":focus")),
      );
    }, 60_000);
  }

  for (const target of ["page", "container"]) {
    it(`keeps Cherry still after scrolling the ${target} during a keyboard move`, async () => {
      const page = await newPage();
      await page.goto("/");
      await page.addStyleTag({
        content: `
          #mounted { ${target === "container" ? "height: 200px; overflow: auto;" : ""} }
          #mounted > div { padding-block: 60px 100vh; }
        `,
      });
      await pressHandle(page, "Apple", ["ArrowDown"]);
      const scroller = page.locator(
        target === "container" ? "#mounted" : "html",
      );
      assert.strictEqual(
        await scroller.evaluate((el) => {
          el.scrollTop = 30;
          return el.scrollTop;
        }),
        30,
      );
      await page.keyboard.press("Enter");
      await waitForText(page, "#fruit", "Banana, Apple, Cherry");
      assert.strictEqual(
        await page
          .locator('[data-sortable-item="Cherry"]')
          .evaluate((row) => row.style.translate),
        "",
      );
    }, 60_000);
  }

  it("lands immediately under reduced motion", async () => {
    const page = await newPage({ reducedMotion: "reduce" });
    await page.goto("/");
    await pressHandle(page, "Apple", ["ArrowDown", "Enter"]);
    await waitForText(page, "#fruit", "Banana, Apple, Cherry");
    assert.strictEqual(
      await page.locator('[data-sortable-item][style*="translate"]').count(),
      0,
    );
  }, 60_000);
});

describe("SortableGroup", () => {
  it("moves a row into an empty list and back", async () => {
    const page = await newPage();
    await page.goto("/");
    const from = await centerOf(handle(page, "Write"));
    const to = await centerOf(page.getByRole("list", { name: "done" }));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await waitForText(page, "#lists", "Test | Write");

    await pressHandle(page, "Write", ["ArrowLeft"]);
    await page
      .getByRole("status")
      .filter({ hasText: "Write, position 1 of 2 in todo" })
      .waitFor();
    assert.isTrue(
      await page.getByRole("button", { name: "Move up" }).isDisabled(),
    );
    assert.isFalse(
      await page.getByRole("button", { name: "Move down" }).isDisabled(),
    );
    await page.keyboard.press("Enter");
    await waitForText(page, "#lists", "Write, Test | ");
  }, 60_000);
});

describe("handle hint", () => {
  it("accepts Escape when activation did not focus the handle", async () => {
    const page = await newPage();
    await page.goto("/");
    const grip = handle(page, "Apple");
    await grip.evaluate((button: HTMLButtonElement) => {
      button.click();
    });
    const done = page.getByRole("button", { name: "Done", exact: true });
    await done.waitFor();
    await page.keyboard.press("Escape");
    await done.waitFor({ state: "detached", timeout: 3000 });
    assert.isTrue(
      await grip.evaluate((node) => node === document.activeElement),
    );
  }, 60_000);

  for (const [name, output, expected] of [
    ["Apple", "#fruit", "Banana, Apple, Cherry"],
    ["Write", "#lists", "Test, Write | "],
  ] as const) {
    it(`keeps the move active when focus leaves ${name} for the hint`, async () => {
      const page = await newPage();
      await page.goto("/");
      const grip = handle(page, name);
      const down = page.getByRole("button", { name: "Move down" });
      const done = page.getByRole("button", { name: "Done", exact: true });
      const original = await page.locator(output).textContent();
      await grip.press("Enter");
      await down.focus();
      await page.keyboard.press("Enter");
      await page
        .locator('[aria-label="Move up"]:not([aria-disabled])')
        .waitFor({ timeout: 3000 });
      await done.focus();
      await page.keyboard.press("Escape");
      await done.waitFor({ state: "detached", timeout: 3000 });
      assert.equal(await page.locator(output).textContent(), original);
      assert.isTrue(await grip.evaluate((el) => el.matches(":focus")));
      await page.keyboard.press("Enter");
      await down.press("Enter");
      await done.press("Enter");
      await waitForText(page, output, expected);
      assert.isTrue(await grip.evaluate((el) => el.matches(":focus")));
    }, 60_000);

    it(`moves ${name} by tap and keeps Escape available`, async () => {
      const page = await newPage({ hasTouch: true });
      await page.goto("/");
      const grip = handle(page, name);
      const up = page.getByRole("button", { name: "Move up" });
      const down = page.getByRole("button", { name: "Move down" });
      const done = page.getByRole("button", { name: "Done", exact: true });
      await grip.tap();
      const box = await grip.boundingBox();
      const hint = await page.locator("[popover]:popover-open").boundingBox();
      assert.isNotNull(box);
      assert.isNotNull(hint);
      assert.isAtLeast(hint.y, box.y + box.height);
      assert.isTrue(await up.isDisabled());
      await down.tap();
      await page
        .locator('[aria-label="Move up"]:not([aria-disabled])')
        .waitFor();
      assert.isTrue(await grip.evaluate((el) => el.matches(":focus")));
      await page.keyboard.press("Escape");
      await done.waitFor({ state: "detached" });
      await grip.tap();
      assert.isTrue(await up.isDisabled());
      await down.tap();
      await done.tap();
      await waitForText(page, output, expected);
      await done.waitFor({ state: "detached" });
    }, 60_000);
  }
});
