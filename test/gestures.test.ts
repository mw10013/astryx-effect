import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const TIMEOUT = 60_000;
const newPage = clientPages("gestures");

const open = async (query: string, options: BrowserContextOptions = {}) => {
  const page = await newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    ...options,
  });
  await page.goto(`/?${query}`);
  await page.locator("#log").waitFor({ state: "attached" });
  await page.waitForTimeout(100);
  return { page, touch: await touchOf(page) };
};

const logOf = async (page: Page) => {
  const text = (await page.locator("#log").textContent()) ?? "";
  return text.split("\n").filter(Boolean);
};
const tagsOf = async (page: Page) =>
  (await logOf(page)).map((line) => /"_tag":"(?<tag>\w+)"/u.exec(line)?.[1]);

const boxOf = async (page: Page, id: string) => {
  const box = await page.locator(`#${id}`).boundingBox();
  if (box === null) throw new Error(`no #${id}`);
  return box;
};
/** Presses a button as code does, while a finger is down. */
const press = (page: Page, name: string) =>
  page.getByText(name, { exact: true }).evaluate((node) => {
    (node as HTMLElement).click();
  });
const settled = async (page: Page, count = 1) => {
  await page.waitForFunction(
    (expected) =>
      ((document.querySelector("#log")?.textContent ?? "").match(
        /"_tag":"Settled"/gu,
      )?.length ?? 0) >= expected,
    count,
  );
};

describe("FieldStatus and Slider motion", () => {
  it(
    "slides in an inserted status and fades the slider value in and out",
    async () => {
      const { page } = await open("part=field-status", { hasTouch: false });
      await page.evaluate(() => {
        document.addEventListener("animationend", (event) => {
          if (event.target instanceof HTMLElement) {
            event.target.dataset.motionFinished = "";
          }
        });
      });
      await page.getByRole("button", { name: "Validate" }).click();
      await page.locator('[role="alert"][data-motion-finished]').waitFor();

      await page.goto("/?part=slider");
      const thumb = page.locator(".astryx-slider-thumb");
      const value = thumb.locator('span[aria-hidden="true"]');
      await value.waitFor({ state: "attached" });
      await value.evaluate((element) => {
        element.addEventListener("transitionend", (event) => {
          if (
            event instanceof TransitionEvent &&
            event.propertyName === "opacity" &&
            element instanceof HTMLElement
          ) {
            element.dataset.faded = getComputedStyle(element).opacity;
          }
        });
      });
      await thumb.hover();
      await thumb.locator('[data-faded="1"] > span').waitFor();
      await page.mouse.move(300, 250);
      await thumb.locator('[data-faded="0"]').waitFor({ state: "attached" });
      await value.locator("span").waitFor({ state: "hidden" });
    },
    TIMEOUT,
  );

  it(
    "keeps a status rendered with the initial view static",
    async () => {
      const { page } = await open("part=field-status&initial");
      assert.strictEqual(
        await page
          .getByRole("alert")
          .evaluate((node) => getComputedStyle(node).animationName),
        "none",
      );
    },
    TIMEOUT,
  );

  it(
    "keeps a long slider value from widening the page while closed",
    async () => {
      const { page } = await open("part=slider&wide-value");
      const dimensions = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      assert.strictEqual(dimensions[0], dimensions[1]);
    },
    TIMEOUT,
  );

  it(
    "removes travel when the system requests reduced motion",
    async () => {
      const { page } = await open("part=field-status", {
        hasTouch: false,
        reducedMotion: "reduce",
      });
      await page.getByRole("button", { name: "Validate" }).click();
      const status = page.getByRole("alert");
      assert.strictEqual(
        await status.evaluate((node) => getComputedStyle(node).animationName),
        "none",
      );
      await page.goto("/?part=slider");
      const thumb = page.locator(".astryx-slider-thumb");
      await thumb.hover();
      const value = thumb.locator('span[aria-hidden="true"]');
      assert.deepStrictEqual(
        await value.evaluate((node) => {
          const style = getComputedStyle(node);
          return [style.transitionDuration, style.transform];
        }),
        ["0.2s, 0s, 0.2s", "none"],
      );
    },
    TIMEOUT,
  );
});

describe("TrackLongPress", () => {
  it(
    "reports a held finger once, where it went down, and makes no click",
    async () => {
      const { page, touch } = await open("part=press");
      await touch.down([30, 15]);
      await page.waitForTimeout(400);
      assert.deepStrictEqual(await logOf(page), []);
      await page.waitForTimeout(250);
      assert.deepStrictEqual(await logOf(page), ['press {"x":30,"y":15}']);
      await touch.up();
      await page.waitForTimeout(400);
      assert.lengthOf(await logOf(page), 1);
      await touch.tap([30, 15]);
      await page.waitForTimeout(400);
      assert.deepStrictEqual((await logOf(page)).slice(1), ["click Card"]);
    },
    TIMEOUT,
  );

  it(
    "ends with a move, a scroll, a second finger or a lift, and not a mouse",
    async () => {
      const { page, touch } = await open("part=press");
      await touch.down([100, 100]);
      await touch.move([100, 100], [114, 100], { steps: 3 });
      await page.waitForTimeout(600);
      await touch.up();
      await touch.down([100, 150]);
      await touch.move([100, 150], [100, 60]);
      await page.waitForTimeout(600);
      await touch.up();
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      await touch.down([100, 100]);
      await touch.down([100, 100], [200, 100]);
      await page.waitForTimeout(600);
      await touch.up();
      await page.mouse.move(100, 100);
      await page.mouse.down();
      await page.waitForTimeout(600);
      await page.mouse.up();
      assert.deepStrictEqual(await logOf(page), []);
    },
    TIMEOUT,
  );

  it(
    "ends with the finger's lift when the report replaces what it pressed",
    async () => {
      const { page, touch } = await open("part=press&swap");
      await touch.down([30, 15]);
      await page.waitForTimeout(650);
      await page.getByText("Other").waitFor();
      await touch.up();
      const after = await page.locator("#press").evaluate((node) => ({
        userSelect: getComputedStyle(node).userSelect,
        hasMenu: node.dispatchEvent(
          new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
        ),
      }));
      assert.deepStrictEqual(after, { userSelect: "auto", hasMenu: true });
      assert.lengthOf(await logOf(page), 1);
    },
    TIMEOUT,
  );
});

describe("the start styles", () => {
  it(
    "draw a surface where its mount would, with no mount",
    async () => {
      const { page } = await open("part=start");
      const pan = await boxOf(page, "pan");
      assert.deepStrictEqual([pan.x, pan.y], [30, 10]);
      assert.strictEqual((await boxOf(page, "snap")).x, 120);
      assert.strictEqual((await boxOf(page, "animate")).x, 200);
      const opacity = await page
        .locator("#animate")
        .evaluate((node) => getComputedStyle(node).opacity);
      assert.strictEqual(opacity, "0");
    },
    TIMEOUT,
  );
});

describe("TrackPan", () => {
  it(
    "follows a finger both ways and stays where it is let go",
    async () => {
      const { page, touch } = await open("part=pan");
      const before = await boxOf(page, "pan");
      await touch.drag([150, 100], [210, 180]);
      await settled(page);
      const after = await boxOf(page, "pan");
      // Claimed at the second step, 12 and 16 pixels in.
      assert.closeTo(after.x - before.x, 48, 1);
      assert.closeTo(after.y - before.y, 64, 1);
      assert.deepStrictEqual(await tagsOf(page), [
        "Started",
        "Released",
        "Settled",
      ]);
      assert.strictEqual(await page.evaluate(() => window.scrollY), 0);
    },
    TIMEOUT,
  );

  it(
    "leaves the other axis to the page's scrolling",
    async () => {
      const { page, touch } = await open("part=pan&axis=x");
      const { x } = await boxOf(page, "pan");
      await touch.drag([150, 180], [160, 60]);
      await page.waitForTimeout(300);
      assert.isAbove(await page.evaluate(() => window.scrollY), 60);
      assert.strictEqual((await boxOf(page, "pan")).x, x);
      assert.deepStrictEqual(await logOf(page), []);
    },
    TIMEOUT,
  );

  it(
    "coasts to the rest it reported, no further than max, and a press stops it",
    async () => {
      const { page, touch } = await open("part=pan&release=coast");
      const { x } = await boxOf(page, "pan");
      await touch.down([50, 100]);
      await touch.move([50, 100], [170, 100], { steps: 8 });
      await touch.up();
      await settled(page);
      const released = (await logOf(page)).find((line) =>
        line.includes("Released"),
      );
      const { at, rest } = JSON.parse(released?.slice(4) ?? "{}") as {
        at: { x: number };
        rest: { x: number };
      };
      assert.isAbove(rest.x - at.x, 50);
      assert.closeTo((await boxOf(page, "pan")).x - x, rest.x, 0.5);

      const second = await open("part=pan&release=coast&max=150");
      await second.touch.down([50, 100]);
      await second.touch.move([50, 100], [170, 100], { steps: 8 });
      await second.touch.up();
      await settled(second.page);
      assert.strictEqual((await boxOf(second.page, "pan")).x, 150);

      const third = await open("part=pan&release=coast");
      await third.touch.down([50, 100]);
      await third.touch.move([50, 100], [170, 100], { steps: 8 });
      await third.touch.up();
      await third.page.waitForTimeout(60);
      await third.touch.tap([200, 100]);
      const stopped = (await boxOf(third.page, "pan")).x;
      await third.page.waitForTimeout(300);
      assert.strictEqual((await boxOf(third.page, "pan")).x, stopped);
      assert.deepStrictEqual(await tagsOf(third.page), [
        "Started",
        "Released",
        "Released",
        "Settled",
      ]);
    },
    TIMEOUT,
  );

  it(
    "goes back after a canceled pointer or a second finger",
    async () => {
      const { page, touch } = await open("part=pan");
      const { x } = await boxOf(page, "pan");
      await touch.down([100, 100]);
      await touch.move([100, 100], [200, 100]);
      await touch.cancel();
      await settled(page);
      assert.strictEqual((await boxOf(page, "pan")).x, x);
      await touch.down([100, 100]);
      await touch.move([100, 100], [200, 100]);
      await touch.down([200, 100], [250, 100]);
      await settled(page, 2);
      await touch.up();
      assert.strictEqual((await boxOf(page, "pan")).x, x);
      assert.deepStrictEqual(await tagsOf(page), [
        "Started",
        "Cancelled",
        "Settled",
        "Started",
        "Cancelled",
        "Settled",
      ]);
    },
    TIMEOUT,
  );

  it(
    "takes a mouse, whose drag presses nothing inside, but not in a field",
    async () => {
      const { page } = await open("part=pan", { hasTouch: false });
      const { x } = await boxOf(page, "pan");
      const card = await page.getByText("Card").boundingBox();
      const [left, top] = [(card?.x ?? 0) + 5, (card?.y ?? 0) + 5];
      await page.mouse.move(left, top);
      await page.mouse.down();
      await page.mouse.move(left + 80, top, { steps: 8 });
      await page.mouse.up();
      await settled(page);
      assert.closeTo((await boxOf(page, "pan")).x - x, 70, 5);
      assert.notInclude((await logOf(page)).join("\n"), "click");
      const field = await page.getByLabel("Name").boundingBox();
      const count = (await logOf(page)).length;
      await page.mouse.move((field?.x ?? 0) + 10, (field?.y ?? 0) + 5);
      await page.mouse.down();
      await page.mouse.move((field?.x ?? 0) + 90, (field?.y ?? 0) + 5);
      await page.mouse.up();
      assert.lengthOf(await logOf(page), count);
    },
    TIMEOUT,
  );

  it(
    "springs to a new position, and jumps under reduced motion",
    async () => {
      const { page } = await open("part=pan");
      const { x } = await boxOf(page, "pan");
      await page.getByText("Right").click();
      await page.waitForTimeout(80);
      const between = (await boxOf(page, "pan")).x - x;
      assert.isAbove(between, 0);
      assert.isBelow(between, 50);
      await settled(page);
      assert.strictEqual((await boxOf(page, "pan")).x - x, 50);

      const reduced = await open("part=pan&release=coast", {
        reducedMotion: "reduce",
      });
      await reduced.page.getByText("Right").click();
      await settled(reduced.page);
      await reduced.touch.down([60, 100]);
      await reduced.touch.move([60, 100], [180, 100], { steps: 8 });
      await reduced.touch.up();
      await settled(reduced.page, 2);
      const released = (await logOf(reduced.page)).find((line) =>
        line.includes("Released"),
      );
      const { at, rest } = JSON.parse(released?.slice(4) ?? "{}") as Record<
        "at" | "rest",
        unknown
      >;
      assert.deepStrictEqual(rest, at);
    },
    TIMEOUT,
  );

  it(
    "gives one pointer to one element, the inner one along its axis",
    async () => {
      const { page, touch } = await open("part=nested");
      await touch.drag([50, 30], [150, 30]);
      await settled(page);
      assert.deepStrictEqual(
        (await logOf(page)).map((line) => line.split(" ")[0]),
        ["inner", "inner", "inner"],
      );
      await touch.drag([150, 30], [150, 130]);
      await settled(page, 2);
      assert.deepStrictEqual(
        (await logOf(page)).slice(3).map((line) => line.split(" ")[0]),
        ["outer", "outer", "outer"],
      );
    },
    TIMEOUT,
  );

  it(
    "makes no click of a mouse's drag, on the surface or around it",
    async () => {
      for (const [query, name] of [
        ["part=clicks", "Surface"],
        ["part=clicks&around", "Around"],
      ] as const) {
        const { page } = await open(query, { hasTouch: false });
        const { x, y } = await boxOf(page, "pan");
        await page.mouse.move(x + 20, y + 20);
        await page.mouse.down();
        await page.mouse.move(x + 90, y + 20, { steps: 8 });
        await page.mouse.up();
        await settled(page);
        assert.notInclude((await logOf(page)).join("\n"), "click");
        await page.locator("#pan").click();
        await page.waitForTimeout(100);
        assert.strictEqual((await logOf(page)).at(-1), `click ${name}`);
      }
    },
    TIMEOUT,
  );

  it(
    "drags on from a position that changed under the finger",
    async () => {
      const { page, touch } = await open("part=pan&axis=x");
      const { x } = await boxOf(page, "pan");
      await touch.down([50, 150]);
      await press(page, "Right");
      await settled(page);
      await touch.move([50, 150], [100, 150], { steps: 5 });
      assert.closeTo((await boxOf(page, "pan")).x - x, 90, 1);
      await touch.up();
    },
    TIMEOUT,
  );

  it(
    "makes no click of a finger's drag that is as short as a tap",
    async () => {
      const { page, touch } = await open("part=clicks");
      await touch.down([100, 100]);
      await touch.move([100, 100], [112, 100], { steps: 1 });
      await touch.up();
      await settled(page);
      await page.waitForTimeout(400);
      assert.deepStrictEqual(await tagsOf(page), [
        "Started",
        "Released",
        "Settled",
      ]);
      await touch.tap([100, 100]);
      await page.waitForTimeout(400);
      assert.strictEqual((await logOf(page)).at(-1), "click Surface");
    },
    TIMEOUT,
  );

  it(
    "leaves a slider inside to the finger",
    async () => {
      const { page, touch } = await open("part=slider");
      const { x } = await boxOf(page, "pan");
      const slider = page.getByRole("slider");
      const box = await page.locator(".astryx-slider-thumb").boundingBox();
      const at = [
        (box?.x ?? 0) + (box?.width ?? 0) / 2,
        (box?.y ?? 0) + (box?.height ?? 0) / 2,
      ] as const;
      await touch.drag(at, [at[0] + 110, at[1]]);
      assert.isAbove(Number(await slider.inputValue()), 40);
      assert.strictEqual((await boxOf(page, "pan")).x, x);
      assert.deepStrictEqual(await logOf(page), []);
    },
    TIMEOUT,
  );

  it(
    "gives the page its cursor back after two drags at once",
    async () => {
      const { page, touch } = await open("part=two");
      const cursor = () =>
        page.evaluate(() => document.documentElement.style.cursor);
      await touch.down([100, 100]);
      await touch.move([100, 100], [130, 100]);
      await page.mouse.move(100, 300);
      await page.mouse.down();
      await page.mouse.move(130, 300, { steps: 4 });
      assert.strictEqual(await cursor(), "grab");
      await touch.up();
      await page.mouse.up();
      await settled(page, 2);
      assert.strictEqual(await cursor(), "");
    },
    TIMEOUT,
  );

  it(
    "ends its drag in a dialog",
    async () => {
      const { page, touch } = await open("part=pan&dialog");
      await page.waitForTimeout(600);
      const { x, y } = await boxOf(page, "pan");
      await touch.drag([x + 60, y + 120], [x + 120, y + 120]);
      await settled(page);
      assert.notInclude(await tagsOf(page), "Cancelled");
      assert.isAbove((await boxOf(page, "pan")).x - x, 40);
    },
    TIMEOUT,
  );
});

describe("TrackSnapPoints", () => {
  it(
    "rests on the nearest point, and a flick goes on to the next",
    async () => {
      const { page, touch } = await open("part=snap&flick=200");
      const { y } = await boxOf(page, "snap");
      await touch.drag([100, y + 150], [100, y + 80]);
      await settled(page);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 100);
      await touch.down([100, y]);
      await touch.move([100, y], [100, y - 90], { steps: 3 });
      await touch.up();
      await settled(page, 2);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 300);
      assert.deepStrictEqual(
        (await logOf(page))
          .filter((line) => line.includes("Released"))
          .map((line) => /"index":(?<index>\d)/u.exec(line)?.[1]),
        ["1", "2"],
      );
    },
    TIMEOUT,
  );

  it(
    "passes one point per drag with maxSteps 1",
    async () => {
      const { page, touch } = await open("part=snap&one");
      const { y } = await boxOf(page, "snap");
      await touch.drag([100, y + 190], [100, y - 90]);
      await settled(page);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 100);
    },
    TIMEOUT,
  );

  it(
    "goes to a new index, and moves with its point at once",
    async () => {
      const { page } = await open("part=snap");
      const { y } = await boxOf(page, "snap");
      await page.getByText("Last").click();
      await settled(page);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 300);
      await page.getByText("Taller").click();
      await page.waitForTimeout(50);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 320);
    },
    TIMEOUT,
  );

  it(
    "drags on from an index that changed under the finger",
    async () => {
      const { page, touch } = await open("part=snap");
      const { y } = await boxOf(page, "snap");
      await touch.down([100, y + 50]);
      await press(page, "Last");
      await settled(page);
      await touch.move([100, y + 50], [100, y + 100], { steps: 5 });
      assert.closeTo((await boxOf(page, "snap")).y - y, -260, 1);
      await touch.up();
    },
    TIMEOUT,
  );

  it(
    "follows a finger past its last point, and springs back",
    async () => {
      const { page, touch } = await open("part=snap");
      const { y } = await boxOf(page, "snap");
      await touch.down([100, y + 50]);
      await touch.move([100, y + 50], [100, y + 130], { steps: 8 });
      assert.closeTo((await boxOf(page, "snap")).y - y, 70, 1);
      await page.waitForTimeout(80);
      await touch.up();
      await settled(page);
      assert.strictEqual((await boxOf(page, "snap")).y, y);
    },
    TIMEOUT,
  );

  it(
    "leaves a drag to a scroller inside that can go that way",
    async () => {
      const { page, touch } = await open("part=snap&scroller");
      const { y } = await boxOf(page, "snap");
      const scrollTop = () =>
        page.locator("#scroller").evaluate((node) => node.scrollTop);
      await touch.drag([100, y + 150], [100, y + 50]);
      await page.waitForTimeout(100);
      assert.isAbove(await scrollTop(), 50);
      assert.strictEqual((await boxOf(page, "snap")).y, y);
      assert.deepStrictEqual(await logOf(page), []);
      await page.locator("#scroller").evaluate((node) => {
        node.scrollTop = 0;
      });
      await touch.down([100, y + 50]);
      await touch.move([100, y + 50], [100, y + 130], { steps: 20 });
      assert.isAbove((await boxOf(page, "snap")).y - y, 60);
      await page.waitForTimeout(80);
      await touch.up();
      await settled(page);
      assert.notInclude(await tagsOf(page), "Cancelled");
    },
    TIMEOUT,
  );

  it(
    "ends its drag in a dialog",
    async () => {
      const { page, touch } = await open("part=snap&dialog");
      await page.waitForTimeout(600);
      const { x, y } = await boxOf(page, "snap");
      await touch.drag([x + 100, y + 150], [x + 100, y + 60]);
      await settled(page);
      assert.strictEqual((await boxOf(page, "snap")).y, y - 100);
    },
    TIMEOUT,
  );
});

describe("AnimateTo", () => {
  it(
    "starts at from, and springs to each new target",
    async () => {
      const { page } = await open("part=animate");
      await settled(page);
      const box = page.locator("#animate");
      const opacity = () =>
        box.evaluate((node) => getComputedStyle(node).opacity);
      assert.strictEqual(await opacity(), "1");
      const { x } = await boxOf(page, "animate");
      await page.getByText("Move").click();
      await page.waitForTimeout(100);
      const between = (await boxOf(page, "animate")).x - x;
      assert.isAbove(between, 0);
      assert.isBelow(between, 200);
      await settled(page, 2);
      assert.strictEqual((await boxOf(page, "animate")).x - x, 200);
    },
    TIMEOUT,
  );
});
