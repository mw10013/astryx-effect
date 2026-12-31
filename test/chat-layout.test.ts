import { assert, expect, it } from "@effect/vitest";
import type { BrowserContextOptions, Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("chat-layout");

const SCROLLERS = {
  layout: ".astryx-chat-layout",
  outer: "#box",
  page: "html",
} as const;

interface Place {
  readonly top: number;
  readonly fromEnd: number;
}

const open = async (
  scroll: keyof typeof SCROLLERS = "layout",
  options: BrowserContextOptions & { readonly show?: string } = {},
) => {
  const { show = "", ...context } = options;
  const page = await newPage(context);
  await page.goto(`/?scroll=${scroll}&${show}`);
  await page.locator("[data-message-id]").first().waitFor();
  const scroller = page.locator(SCROLLERS[scroll]);
  const place = () =>
    scroller.evaluate((element): Place => ({
      top: element.scrollTop,
      fromEnd: element.scrollHeight - element.clientHeight - element.scrollTop,
    }));
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const isAtEnd = () =>
    page.waitForFunction((selector) => {
      const element = document.querySelector(selector);
      return (
        element !== null &&
        element.scrollTop > 0 &&
        element.scrollHeight - element.clientHeight - element.scrollTop <= 1
      );
    }, SCROLLERS[scroll]);
  const topOf = (id: string) =>
    page
      .locator(`[data-message-id="${id}"]`)
      .evaluate((message) => message.getBoundingClientRect().top);
  const scrollTo = (top: number) =>
    scroller.evaluate((element, to) => {
      element.scrollTo({ top: to, behavior: "instant" });
    }, top);
  const toEnd = page.getByRole("button", { name: "Scroll to bottom" });
  return { page, place, press, isAtEnd, topOf, scrollTo, toEnd };
};

const distancesFromEndAfter = (page: Page, name: string, count = 40) =>
  page.evaluate(
    async ([label, frames]) => {
      const scroller = document.querySelector(".astryx-chat-layout");
      if (scroller === null) throw new Error("no layout");
      const button = [...document.querySelectorAll("button")].find(
        ({ textContent }) => textContent === label,
      );
      button?.click();
      const seen: number[] = [];
      for (let frame = 0; frame < frames; frame += 1) {
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });
        seen.push(
          scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop,
        );
      }
      return seen;
    },
    [name, count] as const,
  );

const pause = (page: Page) => page.waitForTimeout(250);

it("opens at its end, follows what streams in, and stops where the reader scrolls to", async () => {
  const { page, place, press, isAtEnd, scrollTo, toEnd } = await open();
  await isAtEnd();
  assert.isFalse(await toEnd.isVisible());
  await press("Stream");
  const before = await place();
  await page.waitForFunction(
    (top) =>
      (document.querySelector(".astryx-chat-layout")?.scrollTop ?? 0) >
      top + 60,
    before.top,
  );
  const { top } = await place();
  await scrollTo(top - 300);
  await toEnd.waitFor();
  const left = await place();
  await pause(page);
  const later = await place();
  assert.approximately(later.top, left.top, 1);
  assert.isAbove(later.fromEnd, left.fromEnd);
  await toEnd.click();
  await toEnd.waitFor({ state: "hidden" });
  await press("Stop");
  await isAtEnd();
  await page.close();
}, 45_000);

it("keeps the first visible message in its place when older ones come above it", async () => {
  const { page, place, press, isAtEnd, topOf, scrollTo } = await open();
  await isAtEnd();
  for (const top of [130, 0]) {
    await scrollTo(top);
    await pause(page);
    const id = await page.evaluate(() => {
      const box = document.querySelector(".astryx-chat-layout");
      const edge = box?.getBoundingClientRect().top ?? 0;
      return [
        ...document.querySelectorAll<HTMLElement>("[data-message-id]"),
      ].find((m) => m.getBoundingClientRect().bottom > edge)?.dataset.messageId;
    });
    const before = await topOf(id ?? "");
    await press("Prepend");
    await pause(page);
    assert.approximately(await topOf(id ?? ""), before, 1);
    assert.isAbove((await place()).top, 300);
  }
  await page.close();
}, 45_000);

it("stops for the wheel, and follows again once it is back at the end", async () => {
  const { page, place, press, isAtEnd, toEnd } = await open();
  await isAtEnd();
  await press("Stream");
  await page.getByRole("log").hover({ position: { x: 40, y: 1000 } });
  await page.mouse.wheel(0, -40);
  await pause(page);
  const { top, fromEnd } = await place();
  await expect
    .poll(async () => (await place()).fromEnd)
    .toBeGreaterThan(fromEnd);
  assert.approximately((await place()).top, top, 1);
  await page.mouse.wheel(0, 5000);
  await pause(page);
  const back = await place();
  await page.waitForFunction(
    (from) =>
      (document.querySelector(".astryx-chat-layout")?.scrollTop ?? 0) >
      from + 60,
    back.top,
  );
  assert.isFalse(await toEnd.isVisible());
  await page.close();
}, 45_000);

it("stops for the keyboard in the log", async () => {
  const { page, place, press, isAtEnd, toEnd } = await open();
  await isAtEnd();
  await press("Stream");
  await page.getByRole("log").focus();
  await page.keyboard.press("PageUp");
  await toEnd.waitFor();
  await pause(page);
  const { top } = await place();
  await pause(page);
  assert.approximately((await place()).top, top, 1);
  await page.keyboard.press("End");
  await press("Stop");
  await isAtEnd();
  await toEnd.waitFor({ state: "hidden" });
  await page.close();
}, 45_000);

it("stops for a finger, whose next drag down follows again", async () => {
  const { page, place, press, isAtEnd } = await open("layout", {
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    isMobile: true,
  });
  await isAtEnd();
  await press("Stream");
  const touch = await touchOf(page);
  const scroller = page.locator(SCROLLERS.layout);
  const settled = await scroller.evaluateHandle((node) => ({
    end: new Promise<void>((resolve) => {
      node.addEventListener(
        "touchend",
        () => {
          node.addEventListener(
            "scrollend",
            () => {
              resolve();
            },
            { once: true },
          );
        },
        { once: true },
      );
    }),
  }));
  await touch.drag([60, 200], [60, 320]);
  await settled.evaluate(({ end }) => end);
  const { top, fromEnd } = await place();
  assert.isAbove(fromEnd, 1);
  await page.waitForFunction(
    (height) =>
      (document.querySelector(".astryx-chat-layout")?.scrollHeight ?? 0) >
      height,
    await scroller.evaluate((node) => node.scrollHeight),
  );
  assert.approximately((await place()).top, top, 1);
  await press("Stop");
  await touch.drag([60, 400], [60, 100]);
  await touch.drag([60, 400], [60, 100]);
  await isAtEnd();
  const { top: end } = await place();
  await press("Append");
  await page.waitForFunction(
    (from) =>
      (document.querySelector(".astryx-chat-layout")?.scrollTop ?? 0) > from,
    end,
  );
  await page.close();
}, 45_000);

it("asks for older messages once each time the reader arrives at the top", async () => {
  const { page, place, isAtEnd, scrollTo } = await open("layout", {
    show: "history",
  });
  const asked = () => page.getByText(/^Asked/u).textContent();
  await isAtEnd();
  await pause(page);
  assert.equal(await asked(), "Asked 0");
  for (const times of [1, 2, 3]) {
    await scrollTo(0);
    await page.waitForTimeout(700);
    assert.equal(await asked(), `Asked ${String(times)}`);
    assert.isAbove((await place()).top, 50);
  }
  await page.close();
}, 45_000);

it("offers new messages to a reader who is elsewhere, and none after history", async () => {
  const { page, press, isAtEnd, scrollTo, toEnd } = await open();
  await isAtEnd();
  await press("Append");
  await isAtEnd();
  assert.isFalse(await toEnd.isVisible());
  await scrollTo(200);
  await toEnd.waitFor();
  await press("Prepend");
  await pause(page);
  assert.isTrue(await toEnd.isVisible());
  await press("Append");
  const offer = page.getByRole("button", { name: "New messages" });
  await offer.focus();
  await page.keyboard.press("Enter");
  await isAtEnd();
  await offer.waitFor({ state: "hidden" });
  assert.isFalse(await toEnd.isVisible());
  await page.close();
}, 45_000);

it("glides to a new message without a message of its own per frame, and jumps under reduced motion", async () => {
  const moving = await open();
  await moving.isAtEnd();
  await moving.press("Stream");
  await pause(moving.page);
  await moving.press("Stop");
  await moving.isAtEnd();
  const glide = await distancesFromEndAfter(moving.page, "Append");
  assert.isAbove(new Set(glide.map(Math.round)).size, 5);
  assert.isBelow(glide.at(-1) ?? Infinity, 2);
  await moving.scrollTo(0);
  await moving.toEnd.waitFor();
  const draws = () =>
    moving.page.evaluate(() => (window as unknown as { draws: number }).draws);
  const before = await draws();
  await moving.toEnd.click();
  await moving.isAtEnd();
  await moving.toEnd.waitFor({ state: "hidden" });
  assert.isAtMost((await draws()) - before, 4);
  await moving.page.close();

  const reduced = await open("layout", { reducedMotion: "reduce" });
  await reduced.isAtEnd();
  const jump = await distancesFromEndAfter(reduced.page, "Append", 6);
  assert.isTrue(jump.slice(1).every((distance) => distance <= 1));
  await reduced.page.close();
}, 45_000);

it("runs the app's commands and opens another conversation at its end", async () => {
  const { page, place, press, isAtEnd, topOf, toEnd } = await open();
  await isAtEnd();
  await press("Go to 25");
  await toEnd.waitFor();
  const box = await page.locator(".astryx-chat-layout").boundingBox();
  assert.approximately(await topOf("25"), box?.y ?? NaN, 1);
  await press("Append");
  await pause(page);
  assert.approximately(await topOf("25"), box?.y ?? NaN, 1);
  await press("End");
  await isAtEnd();
  await press("Go to 25");
  await toEnd.or(page.getByRole("button", { name: "New messages" })).waitFor();
  const frames = await distancesFromEndAfter(page, "Open", 6);
  assert.isTrue(frames.slice(1).every((distance) => distance <= 1));
  await page.getByText("Message 129", { exact: true }).waitFor();
  assert.isBelow((await place()).fromEnd, 2);
  await toEnd.waitFor({ state: "hidden" });
  await page.close();
}, 45_000);

it("keeps the end in view while the composer grows and the box shrinks", async () => {
  const { page, press, isAtEnd, topOf } = await open();
  await isAtEnd();
  const before = await topOf("39");
  await press("Compose");
  await page.waitForFunction(
    (top) =>
      (document.querySelector('[data-message-id="39"]')?.getBoundingClientRect()
        .top ?? Infinity) <
      top - 100,
    before,
  );
  await isAtEnd();
  await press("Shrink");
  await isAtEnd();
  await page.close();
}, 45_000);

for (const scroll of ["page", "outer"] as const)
  it(`follows, holds and jumps when the ${scroll} scrolls`, async () => {
    const { page, place, press, isAtEnd, topOf, scrollTo, toEnd } =
      await open(scroll);
    await isAtEnd();
    const composer = page.getByRole("textbox", { name: "Message" });
    const docked = await composer.boundingBox();
    await press("Append");
    await isAtEnd();
    await scrollTo(200);
    await toEnd.waitFor();
    assert.approximately(
      (await composer.boundingBox())?.y ?? NaN,
      docked?.y ?? NaN,
      1,
    );
    const before = await topOf("26");
    await press("Prepend");
    await pause(page);
    assert.approximately(await topOf("26"), before, 1);
    assert.isAbove((await place()).top, 400);
    await toEnd.click();
    await isAtEnd();
    await page.close();
  }, 45_000);

const PHONE = {
  viewport: { width: 375, height: 460 },
  hasTouch: true,
  isMobile: true,
} as const;

/** Leaves `visible` pixels of the page above a software keyboard. */
const setKeyboard = async (page: Page, visible: number) => {
  await page.evaluate((height) => {
    const viewport = window.visualViewport;
    if (viewport === null) throw new Error("no visual viewport");
    Object.defineProperty(viewport, "height", {
      configurable: true,
      get: () => height,
    });
    viewport.dispatchEvent(new Event("resize"));
  }, visible);
  await pause(page);
};

const liftsOf = (page: Page) =>
  page
    .locator(SCROLLERS.layout)
    .evaluateAll((layouts) =>
      layouts.map((layout) =>
        Number(
          getComputedStyle(layout.lastElementChild ?? layout).bottom.replace(
            "px",
            "",
          ),
        ),
      ),
    );

const bottomOf = (locator: Locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().bottom);

it("lifts the composer over a software keyboard of any height, and back", async () => {
  const { page, isAtEnd, topOf, toEnd } = await open("layout", PHONE);
  await isAtEnd();
  const composer = page.getByRole("textbox", { name: "Message" });
  const low = await bottomOf(composer);
  await composer.focus();
  for (const visible of [260, 230, 300]) {
    await setKeyboard(page, visible);
    const bottom = await bottomOf(composer);
    assert.isAtMost(bottom, visible);
    assert.isAbove(bottom, visible - 30);
    await isAtEnd();
    const top = await composer.evaluate(
      (element) => element.getBoundingClientRect().top,
    );
    assert.isBelow(await topOf("39"), top);
    assert.isFalse(await toEnd.isVisible());
  }
  await setKeyboard(page, 460);
  assert.approximately(await bottomOf(composer), low, 1);
  await isAtEnd();
  await page.close();
}, 45_000);

it("leaves what the reader sees in place as the keyboard changes", async () => {
  const { page, place, isAtEnd, topOf, scrollTo } = await open("layout", PHONE);
  await isAtEnd();
  await page.getByRole("textbox", { name: "Message" }).focus();
  await setKeyboard(page, 260);
  await isAtEnd();
  await scrollTo((await place()).top - 120);
  await pause(page);
  const before = await topOf("36");
  for (const visible of [230, 260, 300]) {
    await setKeyboard(page, visible);
    assert.approximately(await topOf("36"), before, 1);
  }
  await page.close();
}, 45_000);

it("lifts only the layout with focus, and measures again as the page scrolls", async () => {
  const { page } = await open("layout", { ...PHONE, show: "two" });
  const composers = page.getByRole("textbox", { name: "Message" });
  await composers.first().focus();
  await setKeyboard(page, 300);
  const [first = 0, second] = await liftsOf(page);
  assert.isAbove(first, 100);
  assert.equal(second, 0);
  await page.evaluate(() => {
    scrollBy({ top: 80, behavior: "instant" });
  });
  await pause(page);
  assert.approximately((await liftsOf(page))[0] ?? NaN, first - 80, 1);
  await composers.last().evaluate((element) => {
    element.focus({ preventScroll: true });
  });
  await pause(page);
  const [left, entered = 0] = await liftsOf(page);
  assert.equal(left, 0);
  assert.isAbove(entered, 100);
  await page.close();
}, 45_000);

it("keeps a scroll that a new message comes right after", async () => {
  const { page, place, isAtEnd } = await open("layout", { show: "links" });
  await isAtEnd();
  await page.evaluate(() => {
    document.querySelector("a")?.focus();
    [...document.querySelectorAll("button")]
      .find(({ textContent }) => textContent === "Append")
      ?.click();
  });
  await page.locator('[data-message-id="40"]').waitFor();
  await pause(page);
  assert.isBelow((await place()).top, 100);
  await page.close();
}, 45_000);

it("keeps the line the reader sees in place as its own message grows above it", async () => {
  const { page, press, isAtEnd, scrollTo, place } = await open("layout", {
    show: "long",
  });
  await isAtEnd();
  await scrollTo((await place()).top - 500);
  await pause(page);
  const line = page.locator("#line-40");
  const before = await bottomOf(line);
  const { top } = await place();
  await press("Unfold");
  await pause(page);
  assert.approximately(await bottomOf(line), before, 1);
  assert.approximately((await place()).top, top + 200, 1);
  await page.close();
}, 45_000);

it("opens a conversation at its end right after a wheel", async () => {
  const { page, isAtEnd } = await open();
  await isAtEnd();
  await page
    .locator(SCROLLERS.layout)
    .dispatchEvent("wheel", { deltaY: 40, bubbles: true });
  const frames = await distancesFromEndAfter(page, "Open", 6);
  assert.isTrue(frames.slice(1).every((distance) => distance <= 1));
  await page.close();
}, 45_000);

it("glides on while a wheel scrolls nothing", async () => {
  const { page, isAtEnd } = await open();
  await isAtEnd();
  await page.evaluate(() => {
    setInterval(() => {
      document
        .querySelector(".astryx-chat-layout")
        ?.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }));
    }, 10);
  });
  const glide = await distancesFromEndAfter(page, "Append", 60);
  assert.isAtMost(glide.at(-1) ?? Infinity, 1);
  await page.close();
}, 45_000);

it("tells of a new message where the end is not followed, until the reader is there", async () => {
  const { page, press } = await open("layout", { show: "unfollowed" });
  const viewport = page.locator("#unfollowed");
  const top = () => viewport.evaluate(({ scrollTop }) => scrollTop);
  await page.getByText("None new", { exact: true }).waitFor();
  await pause(page);
  const before = await top();
  assert.isAbove(before, 0);
  await press("Append");
  await page.getByText("New", { exact: true }).waitFor();
  assert.approximately(await top(), before, 1);
  await viewport.evaluate((element) => {
    element.scrollTo({ top: element.scrollHeight, behavior: "instant" });
  });
  await page.getByText("None new", { exact: true }).waitFor();
  await page.close();
}, 45_000);

it("keeps the end in view as something after the layout grows", async () => {
  const { page, press, isAtEnd } = await open("outer", { show: "block" });
  await isAtEnd();
  const height = () =>
    page.locator("#box").evaluate(({ scrollHeight }) => scrollHeight);
  const before = await height();
  await press("Footer");
  await pause(page);
  assert.isAbove(await height(), before + 100);
  await isAtEnd();
  await page.close();
}, 45_000);

for (const scroll of ["layout", "outer", "page"] as const)
  it(`shows each link that takes focus above the composer when the ${scroll} scrolls`, async () => {
    const { page, place, isAtEnd, scrollTo } = await open(scroll, {
      show: "links",
    });
    await isAtEnd();
    const composer = page.getByRole("textbox", { name: "Message" });
    await scrollTo(300);
    await pause(page);
    await composer.focus();
    await page.keyboard.type("Hi");
    await pause(page);
    assert.approximately((await place()).top, 300, 1);
    await scrollTo(0);
    await page.getByRole("link").first().focus();
    for (let link = 1; link < 20; link += 1) {
      await page.keyboard.press("Tab");
      const { bottom, dock } = await page.evaluate(() => ({
        bottom: document.activeElement?.getBoundingClientRect().bottom ?? NaN,
        dock:
          document.querySelector("textarea")?.getBoundingClientRect().top ??
          NaN,
      }));
      assert.isAtMost(bottom, dock);
    }
    await page.close();
  }, 45_000);
