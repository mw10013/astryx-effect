import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const TIMEOUT = 60_000;
const WIDTH = 390;
const newPage = clientPages("swipe-actions");

const open = async (query = "", options: BrowserContextOptions = {}) => {
  const page = await newPage({
    viewport: { width: WIDTH, height: 844 },
    hasTouch: true,
    ...options,
  });
  await page.goto(`/?${query}`);
  await page.getByText("Row One").waitFor();
  await page.waitForTimeout(100);
  const touch = await touchOf(page);
  /** Drags the row at this place in the list from `from` to `to`. */
  const swipe = async (row: number, from: number, to: number) => {
    const y = await middleOf(page, row);
    await touch.drag([from, y], [to, y]);
  };
  return { page, touch, swipe };
};

const rows = (page: Page) => page.getByRole("listitem");
const middleOf = async (page: Page, row: number) => {
  const box = await rows(page).nth(row).boundingBox();
  return (box?.y ?? 0) + (box?.height ?? 0) / 2;
};
/** How far a row is from its place, at rest. */
const offset = async (page: Page, row = 0) => {
  let last: number | undefined;
  for (;;) {
    const x = (await rows(page).nth(row).boundingBox())?.x ?? 0;
    if (x === last) return x;
    last = x;
    await page.waitForTimeout(80);
  }
};
const action = (page: Page, name: string, row = 0) =>
  rows(page).nth(row).getByRole("button", { name, exact: true });
const logOf = async (page: Page) => {
  const text = (await page.locator("#log").textContent()) ?? "";
  return text.split("\n").filter(Boolean);
};
/** Changes the rows as the app would, with no press that closes one. */
const toggle = (page: Page, flag: string) =>
  page.getByRole("button", { name: flag, exact: true }).evaluate((node) => {
    (node as HTMLElement).click();
  });
const xOf = async (page: Page, id: string) =>
  (await page.locator(`#${id}`).boundingBox())?.x ?? 0;
const middle = async (page: Page, name: string, row = 0) => {
  const box = await action(page, name, row).boundingBox();
  if (box === null) throw new Error(`no ${name}`);
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};
/** The name of the button a finger would press here. */
const buttonAt = (page: Page, [x, y]: readonly [number, number]) =>
  page.evaluate(
    (at) =>
      document
        .elementFromPoint(at.x, at.y)
        ?.closest("button")
        ?.textContent.trim(),
    { x, y },
  );

describe("a row's swipe actions", () => {
  it(
    "opens by a finger past half of its actions, and acts on a press",
    async () => {
      const { page, touch, swipe } = await open();
      await swipe(0, 300, 260);
      assert.strictEqual(await offset(page), 0);
      await swipe(0, 300, 200);
      const flag = await action(page, "Flag").boundingBox();
      const remove = await action(page, "Delete").boundingBox();
      assert.closeTo(
        await offset(page),
        -((flag?.width ?? 0) + (remove?.width ?? 0)),
        0.1,
      );
      assert.closeTo((remove?.x ?? 0) + (remove?.width ?? 0), WIDTH, 0.5);
      await touch.tap(await middle(page, "Flag"));
      await page.waitForTimeout(100);
      assert.deepStrictEqual(await logOf(page), ["flag One"]);
      assert.strictEqual(await offset(page), 0);
      await swipe(0, 300, 200);
      await offset(page);
      await touch.tap(await middle(page, "Delete"));
      await page.getByText("Row One").waitFor({ state: "detached" });
    },
    TIMEOUT,
  );

  it(
    "opens the other side the other way, and mirrors right to left",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 100, 200);
      assert.isAbove(await offset(page), 70);
      assert.strictEqual(
        await buttonAt(page, await middle(page, "Read")),
        "Read",
      );
      const rtl = await open("rtl");
      await rtl.swipe(0, 100, 200);
      assert.isAbove(await offset(rtl.page), 140);
      const remove = await action(rtl.page, "Delete").boundingBox();
      assert.closeTo(remove?.x ?? -1, 0, 0.5);
      assert.strictEqual(
        await buttonAt(rtl.page, await middle(rtl.page, "Flag")),
        "Flag",
      );
    },
    TIMEOUT,
  );

  it(
    "closes on its content, elsewhere and by a scroll, and opens nothing",
    async () => {
      const { page, touch, swipe } = await open();
      const y = await middleOf(page, 0);
      await swipe(0, 300, 200);
      await offset(page);
      await touch.tap([60, y]);
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), []);
      await swipe(0, 300, 200);
      await offset(page);
      await swipe(1, 300, 200);
      assert.strictEqual(await offset(page), 0);
      assert.isBelow(await offset(page, 1), -100);
      await touch.drag([60, await middleOf(page, 1)], [60, 20]);
      assert.strictEqual(await offset(page, 1), 0);
      await touch.tap([60, 10]);
    },
    TIMEOUT,
  );

  it(
    "leaves a scroll that starts on it to the page, and a tap to the row",
    async () => {
      const { page, touch } = await open();
      const y = await middleOf(page, 2);
      await touch.tap([60, y]);
      await page.waitForTimeout(100);
      assert.deepStrictEqual(await logOf(page), ["open Three"]);
      await touch.drag([200, y], [205, y - 100]);
      await page.waitForTimeout(300);
      assert.isAbove(await page.evaluate(() => window.scrollY), 50);
      assert.strictEqual(await offset(page, 2), 0);
      assert.lengthOf(await logOf(page), 1);
    },
    TIMEOUT,
  );

  it(
    "performs the outermost action by a full swipe",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 60, 380);
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), ["read One"]);
      // Two actions: the first drag opens them, the next goes through.
      await swipe(0, 380, 10);
      assert.isBelow(await offset(page), -100);
      assert.lengthOf(await logOf(page), 1);
      await swipe(0, 380, 10);
      await page.getByText("Row One").waitFor({ state: "detached" });
      assert.deepStrictEqual(await logOf(page), ["read One", "delete One"]);
    },
    TIMEOUT,
  );

  it(
    "closes when a full swipe is taken back, and after a canceled pointer",
    async () => {
      const { page, touch } = await open();
      const y = await middleOf(page, 0);
      await touch.down([60, y]);
      await touch.move([60, y], [380, y]);
      await touch.move([380, y], [160, y]);
      await page.waitForTimeout(80);
      await touch.up();
      assert.strictEqual(await offset(page), 0);
      await touch.down([60, y]);
      await touch.move([60, y], [200, y]);
      await touch.cancel();
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), []);
    },
    TIMEOUT,
  );

  it(
    "never rests open when it commits",
    async () => {
      const { page, swipe } = await open("behavior=commit");
      await swipe(0, 60, 180);
      assert.strictEqual(await offset(page), 0);
      await swipe(0, 60, 380);
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), ["read One"]);
    },
    TIMEOUT,
  );

  it(
    "shows an action that the keyboard reaches, and acts on it",
    async () => {
      const { page } = await open("", { hasTouch: false });
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const focused = () =>
        page.evaluate(() => document.activeElement?.textContent.trim());
      assert.strictEqual(await focused(), "Read");
      assert.isAbove(await offset(page), 70);
      assert.strictEqual(
        await buttonAt(page, await middle(page, "Read")),
        "Read",
      );
      await page.keyboard.press("Tab");
      assert.strictEqual(await focused(), "Flag");
      assert.isBelow(await offset(page), -140);
      await page.keyboard.press("Enter");
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), ["flag One"]);
      assert.include(await focused(), "Row One");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Escape");
      assert.strictEqual(await offset(page), 0);
      assert.include(await focused(), "Row One");
      for (const _ of ["Read", "Flag", "Delete"])
        await page.keyboard.press("Tab");
      assert.isBelow(await offset(page), -140);
      await page.keyboard.press("Tab");
      assert.strictEqual(await offset(page), 0);
      assert.include(await focused(), "Row Two");
    },
    TIMEOUT,
  );

  it(
    "gives a screen reader every action as a button, open or not",
    async () => {
      const { page } = await open("static");
      assert.strictEqual(
        await rows(page).nth(2).ariaSnapshot(),
        [
          "- listitem:",
          "  - text: Row Three Its description",
          '  - button "Read"',
          '  - button "Flag" [disabled]',
          '  - button "Delete"',
        ].join("\n"),
      );
      await action(page, "Read", 2).evaluate((node) => {
        (node as HTMLElement).click();
      });
      await action(page, "Flag", 2).evaluate((node) => {
        (node as HTMLElement).click();
      });
      await page.waitForTimeout(100);
      assert.deepStrictEqual(await logOf(page), ["read Three"]);
      await action(page, "Read", 1).focus();
      await offset(page, 1);
      await page.keyboard.press("Escape");
      assert.isTrue(
        await rows(page)
          .nth(1)
          .evaluate((node) => node === document.activeElement),
      );
      // The disabled row under the list has none.
      const reads = page.getByRole("button", { name: "Read", exact: true });
      assert.strictEqual(await reads.count(), 3);
    },
    TIMEOUT,
  );

  it(
    "stays put under a mouse, and jumps under reduced motion",
    async () => {
      const { page } = await open("", { hasTouch: false });
      const y = await middleOf(page, 0);
      await page.mouse.move(300, y);
      await page.mouse.down();
      await page.mouse.move(150, y, { steps: 5 });
      assert.strictEqual(await offset(page), 0);
      await page.mouse.up();

      const reduced = await open("", { reducedMotion: "reduce" });
      await action(reduced.page, "Flag").focus();
      await reduced.page.waitForTimeout(50);
      const x = (await rows(reduced.page).first().boundingBox())?.x ?? 0;
      assert.strictEqual(x, await offset(reduced.page));
      assert.isBelow(x, -140);
      await reduced.page.keyboard.press("Escape");
      await reduced.swipe(0, 60, 380);
      await reduced.page.waitForTimeout(50);
      assert.deepStrictEqual(await logOf(reduced.page), ["read One"]);
      assert.strictEqual(await offset(reduced.page), 0);
    },
    TIMEOUT,
  );

  it(
    "makes room for actions that arrive while it is open",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 300, 200);
      const before = await offset(page);
      await toggle(page, "more");
      await page.waitForTimeout(200);
      assert.isBelow(await offset(page), before - 70);
    },
    TIMEOUT,
  );

  it(
    "performs only the action it was let go for, while that can act",
    async () => {
      const { page, touch, swipe } = await open();
      const y = await middleOf(page, 0);
      await touch.down([60, y]);
      await touch.move([60, y], [380, y]);
      await toggle(page, "no-read");
      await page.waitForTimeout(80);
      await touch.up();
      assert.strictEqual(await offset(page), 0);

      await swipe(0, 380, 200);
      await offset(page);
      await touch.down([380, y]);
      await touch.move([380, y], [10, y]);
      await page.waitForTimeout(80);
      await page.evaluate(() => {
        const remove = [...document.querySelectorAll("button")].find(
          ({ textContent }) => textContent === "no-delete",
        );
        document.addEventListener("pointerup", () => remove?.click(), {
          once: true,
        });
      });
      await touch.up();
      await page.waitForTimeout(500);
      assert.strictEqual(await offset(page), 0);
      assert.deepStrictEqual(await logOf(page), []);
    },
    TIMEOUT,
  );

  it(
    "sends a removal once, and holds the row out of reach",
    async () => {
      const { page, touch, swipe } = await open("keep");
      await swipe(0, 300, 200);
      await offset(page);
      const remove = await middle(page, "Delete");
      await touch.tap(remove);
      await touch.tap(remove);
      await page.waitForTimeout(600);
      assert.isAtMost(await offset(page), -WIDTH);
      assert.deepStrictEqual(await logOf(page), ["delete One"]);

      await swipe(1, 380, 200);
      await offset(page, 1);
      await swipe(1, 380, 10);
      await page.waitForTimeout(600);
      for (const name of ["Delete", "Flag"]) {
        const button = rows(page).nth(1).locator("button", { hasText: name });
        await button.focus();
        assert.isFalse(
          await button.evaluate((node) => node === document.activeElement),
        );
        await page.keyboard.press("Enter");
      }
      await page.waitForTimeout(100);
      assert.isAtMost(await offset(page, 1), -WIDTH);
      assert.deepStrictEqual(await logOf(page), ["delete One", "delete Two"]);
    },
    TIMEOUT,
  );

  it(
    "stays closed when the actions of an open side come back",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 300, 200);
      assert.isBelow(await offset(page), -100);
      await toggle(page, "off");
      await page.waitForTimeout(100);
      assert.strictEqual(await offset(page), 0);
      await toggle(page, "off");
      await page.waitForTimeout(100);
      assert.strictEqual(await offset(page), 0);
    },
    TIMEOUT,
  );

  it(
    "makes room for an action that grows while it is open",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 300, 200);
      const before = await offset(page);
      await toggle(page, "long");
      await page.waitForTimeout(200);
      assert.isBelow(await offset(page), before - 10);
      const remove = await action(page, "Delete").boundingBox();
      assert.closeTo((remove?.x ?? 0) + (remove?.width ?? 0), WIDTH, 0.5);
    },
    TIMEOUT,
  );

  it(
    "closes on a wheel's scroll, unless an action has the focus",
    async () => {
      const { page, swipe } = await open();
      await swipe(0, 300, 200);
      assert.isBelow(await offset(page), -100);
      await page.mouse.move(100, 500);
      await page.mouse.wheel(0, 20);
      await page.waitForTimeout(100);
      assert.strictEqual(await offset(page), 0);
      await action(page, "Flag").focus();
      assert.isBelow(await offset(page), -100);
      const top = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, 100);
      await page.waitForFunction((before) => window.scrollY > before, top);
      assert.isBelow(await offset(page), -100);
    },
    TIMEOUT,
  );

  it(
    "takes back the tab stop that a row with nothing to press got",
    async () => {
      const { page } = await open("static");
      const row = rows(page).nth(1);
      await action(page, "Read", 1).focus();
      await offset(page, 1);
      await page.keyboard.press("Escape");
      assert.strictEqual(await row.getAttribute("tabindex"), "-1");
      await page.keyboard.press("Tab");
      assert.isNull(await row.getAttribute("tabindex"));
    },
    TIMEOUT,
  );

  it(
    "leaves a drag to a scroller inside that can go that way",
    async () => {
      const { page, touch } = await open("inside");
      const scroller = page.locator("#scroller");
      const x = await xOf(page, "scroller");
      const box = await scroller.boundingBox();
      const y = (box?.y ?? 0) + 10;
      let furthest = 0;
      await touch.down([x + 150, y]);
      for (let at = x + 150; at > x + 30; at -= 10) {
        await touch.move([at, y], [at - 10, y], { steps: 1 });
        furthest = Math.max(furthest, x - (await xOf(page, "scroller")));
      }
      await page.waitForTimeout(80);
      await touch.up();
      await page.waitForTimeout(500);
      assert.strictEqual(furthest, 0);
      assert.isAbove(await scroller.evaluate((node) => node.scrollLeft), 50);

      await scroller.evaluate((node) => {
        node.scrollLeft = 0;
      });
      await touch.drag([x + 30, y], [x + 130, y]);
      await page.waitForTimeout(500);
      assert.isAbove((await xOf(page, "scroller")) - x, 70);
    },
    TIMEOUT,
  );

  it(
    "leaves a drag to a pan inside, however slow",
    async () => {
      const { page, touch } = await open("inside");
      const x = await xOf(page, "scroller");
      const box = await page.locator("#inner").boundingBox();
      const at = [(box?.x ?? 0) + 20, (box?.y ?? 0) + 10] as const;
      await touch.down(at);
      await touch.move(at, [at[0] + 60, at[1]], { steps: 30 });
      assert.strictEqual(await xOf(page, "scroller"), x);
      await touch.up();
      assert.deepStrictEqual(await logOf(page), ["pan inner"]);
    },
    TIMEOUT,
  );

  for (const layer of ["dialog", "drawer"])
    it(
      `swipes in a ${layer}, which stays where it is`,
      async () => {
        const { page, touch } = await open(`in=${layer}`);
        await page.waitForTimeout(600);
        const row = rows(page).first();
        const box = await row.boundingBox();
        const [x, y, width] = [
          box?.x ?? 0,
          (box?.y ?? 0) + (box?.height ?? 0) / 2,
          box?.width ?? 0,
        ];
        const popup = page.getByRole("dialog");
        const popupX = async () => (await popup.boundingBox())?.x;
        const before = await popupX();
        await touch.down([x + 60, y]);
        await touch.move([x + 60, y], [x + 160, y]);
        assert.strictEqual(await popupX(), before);
        await page.waitForTimeout(80);
        await touch.up();
        assert.isAbove((await offset(page)) - x, 70);
        await touch.drag([x + 160, y], [x + 60, y]);
        assert.strictEqual(await offset(page), x);
        await touch.drag([x + width - 10, y], [x + width - 130, y]);
        assert.isBelow((await offset(page)) - x, -100);
        await touch.drag([x + width - 10, y], [x + 4, y]);
        await page.getByText("Row One").waitFor({ state: "detached" });
        assert.deepStrictEqual(await logOf(page), ["delete One"]);
        assert.strictEqual(await popupX(), before);
      },
      TIMEOUT,
    );

  it(
    "keeps a removed row out of sight when the page gets wider",
    async () => {
      const { page, swipe } = await open("keep");
      await swipe(0, 380, 200);
      await offset(page);
      await swipe(0, 380, 10);
      await page.waitForTimeout(600);
      assert.deepStrictEqual(await logOf(page), ["delete One"]);
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(200);
      const box = await rows(page).first().boundingBox();
      assert.strictEqual(box?.width, 844);
      assert.isAtMost((box?.x ?? 0) + (box?.width ?? 0), 0);
    },
    TIMEOUT,
  );
});
