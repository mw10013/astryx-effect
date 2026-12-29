import { assert, describe, it, vi } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("layer-provider");

const VIEWPORT = { width: 600, height: 900 };
const GUTTER = 16;
const BARS = { blockStart: 50, blockEnd: 90, inlineStart: 120, inlineEnd: 60 };

const open = async (
  dir: "ltr" | "rtl",
  query: Record<string, string>,
  viewport = VIEWPORT,
) => {
  const page = await newPage({ viewport, reducedMotion: "reduce" });
  await page.addInitScript((direction) => {
    addEventListener("DOMContentLoaded", () => {
      document.documentElement.dir = direction;
      document.documentElement.style.setProperty("--bar-height", "90px");
    });
  }, dir);
  await page.goto(`/?${new URLSearchParams(query).toString()}`, {
    timeout: 55_000,
  });
  await page.locator("main").waitFor();
  return page;
};

const popupViewportGaps = (
  page: Page,
  dir: "ltr" | "rtl",
  selector = ":popover-open",
) =>
  page.evaluate(
    ([popups, isRtl]) => {
      const boxes = [
        ...document.querySelectorAll(`:is(${popups}), :is(${popups}) *`),
      ]
        .filter((node) => node.checkVisibility())
        .map((node) => node.getBoundingClientRect())
        .filter(
          ({ width, height }) =>
            width > 1 && height > 1 && width < window.innerWidth,
        );
      if (boxes.length === 0) return null;
      const left = Math.min(...boxes.map((box) => box.left));
      const right =
        window.innerWidth - Math.max(...boxes.map((box) => box.right));
      return {
        blockStart: Math.min(...boxes.map((box) => box.top)),
        blockEnd:
          window.innerHeight - Math.max(...boxes.map((box) => box.bottom)),
        inlineStart: isRtl ? right : left,
        inlineEnd: isRtl ? left : right,
      };
    },
    [selector, dir === "rtl"] as const,
  );

const press = async (page: Page) => {
  await page.locator("#corner button, #corner input").first().click();
};
const hover = async (page: Page) => {
  await page.locator("#corner").hover();
};

const OPENED_BY = {
  Popover: press,
  HoverCard: hover,
  Tooltip: hover,
  InfoTip: press,
  Heading: hover,
  Timestamp: hover,
  DropdownMenu: press,
  ContextMenu: (page) => page.locator("#corner p").click({ button: "right" }),
  TabMenu: press,
  TopNavMenu: press,
  Selector: press,
  MultiSelector: press,
  ComplexSelector: press,
  TransferListSelector: press,
  Typeahead: async (page) => {
    await press(page);
    await page.keyboard.press("ArrowDown");
  },
  Tokenizer: async (page) => {
    await press(page);
    await page.keyboard.press("ArrowDown");
  },
  Autocomplete: async (page) => {
    await press(page);
    await page.keyboard.type("a");
  },
  DateInput: press,
  DateRangeInput: press,
  "Table's menu": (page) =>
    page.locator("#corner th").click({ button: "right" }),
  "Table's cut text": (page) => page.locator("#corner td").hover(),
  "DropdownMenu's submenu": async (page) => {
    await press(page);
    await page.getByRole("menuitem", { name: "Ada" }).waitFor();
  },
  NavHeadingMenu: press,
  SideNavItem: press,
  TopNavMegaMenu: press,
  PowerSearch: press,
  Chart: (page) =>
    page.locator("#corner rect[fill=transparent]").last().hover(),
} satisfies Record<string, (page: Page) => Promise<void>>;

const OWN_GUTTERS = new Map([
  ["Chart", 8],
  ["Table's menu", 5],
  ["Table's cut text", 8],
]);

type Edges = Record<keyof typeof BARS, number>;

const isClearOf = (gap: Edges | null, bars: Edges) =>
  gap !== null &&
  (Object.keys(bars) as (keyof Edges)[]).every(
    (edge) => gap[edge] >= bars[edge] - 0.5,
  );

const assertClear = (
  page: Page,
  dir: "ltr" | "rtl",
  bars: Edges,
  selector?: string,
) =>
  vi.waitFor(
    async () => {
      const gap = await popupViewportGaps(page, dir, selector);
      assert.isTrue(
        isClearOf(gap, bars),
        `${JSON.stringify(gap)} is not clear of ${JSON.stringify(bars)}`,
      );
    },
    { timeout: 3000, interval: 50 },
  );

const withGutter = (bars: Edges, gutter: number): Edges => ({
  blockStart: bars.blockStart + gutter,
  blockEnd: bars.blockEnd + gutter,
  inlineStart: bars.inlineStart + gutter,
  inlineEnd: bars.inlineEnd + gutter,
});

describe("LayerProvider", () => {
  for (const [port, show] of Object.entries(OPENED_BY)) {
    it(`keeps ${port}'s popup clear of the bars, and only then`, async () => {
      const clear = withGutter(BARS, OWN_GUTTERS.get(port) ?? GUTTER);
      const query = {
        port,
        end: "62px",
        // Its panel covers the heading, so at 100px it clears the bar anyway.
        ...(port === "NavHeadingMenu" && { offset: "130px" }),
      };
      const page = await open("ltr", { ...query, inset: "css" });
      await show(page);
      await assertClear(page, "ltr", clear);
      const bare = await open("ltr", query);
      await show(bare);
      await vi.waitFor(async () => {
        const gap = await popupViewportGaps(bare, "ltr");
        assert.isNotNull(gap);
        assert.isFalse(isClearOf(gap, clear), JSON.stringify(gap));
      });
      await page.close();
      await bare.close();
    }, 60_000);
  }

  // At each `offset` the popup covers a bar when the caller's padding wins.
  for (const [port, offset] of [
    ["Popover", "170px"],
    ["HoverCard", "100px"],
    ["Tooltip", "100px"],
    ["DropdownMenu", "100px"],
    ["DropdownMenu's submenu", "160px"],
    ["ContextMenu", "100px"],
    ["Selector", "100px"],
    ["MultiSelector", "100px"],
    ["ComplexSelector", "170px"],
    ["Typeahead", "100px"],
    ["Tokenizer", "100px"],
    ["Autocomplete", "100px"],
    ["DateInput", "100px"],
  ] as const)
    it(`adds the bars to the padding a caller gives ${port}`, async () => {
      const page = await open("ltr", {
        port,
        offset,
        end: "62px",
        inset: "css",
        flush: "",
      });
      await OPENED_BY[port](page);
      await assertClear(page, "ltr", BARS);
      await page.close();
    }, 60_000);

  it("moves a chat's suggestions off the caret to clear the bars", async () => {
    const page = await open("ltr", {
      port: "ChatComposer",
      inline: "start",
      start: "0px",
      inset: "css",
    });
    await page.locator("#corner [role=textbox]").click();
    await page.keyboard.type("@");
    await assertClear(page, "ltr", withGutter(BARS, GUTTER));
    await page.close();
  }, 60_000);

  it("moves a chat's pasted text over its chip when neither side is free", async () => {
    const page = await open(
      "ltr",
      {
        port: "ChatComposer",
        inline: "start",
        inset: "css",
        offset: "200px",
      },
      { width: 600, height: 520 },
    );
    const editor = page.locator("#corner [role=textbox]");
    await editor.click();
    await editor.evaluate((node, text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", text);
      node.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData,
          bubbles: true,
          cancelable: true,
        }),
      );
    }, "A long line of text. ".repeat(80));
    await editor.getByRole("button").click();
    await assertClear(page, "ltr", withGutter(BARS, GUTTER));
    await page.close();
  }, 60_000);

  it("keeps a table's cut text above the bottom bar", async () => {
    const page = await open("ltr", {
      port: "Table's cut text",
      inset: "css",
      offset: "20px",
    });
    await page.locator("#corner td").hover();
    await assertClear(page, "ltr", withGutter(BARS, 8));
    await page.close();
  }, 60_000);

  it("follows lengths and a direction that only a stylesheet changes", async () => {
    const page = await open("ltr", {
      port: "Popover",
      inset: "css",
      offset: "350px",
      end: "150px",
    });
    await page.addStyleTag({ content: ":root { font-size: 24px }" });
    await press(page);
    const grown = { ...BARS, blockStart: 66, inlineEnd: 90 };
    await assertClear(page, "ltr", withGutter(grown, GUTTER));
    await page.addStyleTag({
      content: ":root { --bar-height: 300px !important }",
    });
    const taller = { ...grown, blockEnd: 300 };
    await assertClear(page, "ltr", withGutter(taller, GUTTER));
    await page.addStyleTag({ content: "body { direction: rtl }" });
    await assertClear(page, "rtl", withGutter(taller, GUTTER));
    await page.close();
  }, 60_000);

  it("adds nothing to scroll, press or read, and stays behind the content", async () => {
    const page = await open("ltr", { port: "Popover", inset: "css" });
    const found = await page.locator("#corner").evaluate((corner) => {
      const lengths = corner.parentElement?.lastElementChild;
      return {
        isFirst: corner === corner.parentElement?.firstElementChild,
        isHidden: lengths?.getAttribute("aria-hidden"),
        scrolls:
          document.documentElement.scrollWidth > window.innerWidth ||
          document.documentElement.scrollHeight > window.innerHeight,
        hit: document
          .elementsFromPoint(1, 1)
          .some((node) => lengths?.contains(node)),
      };
    });
    assert.deepStrictEqual(found, {
      isFirst: true,
      isHidden: "true",
      scrolls: false,
      hit: false,
    });
    await page.close();
  }, 60_000);

  for (const dir of ["ltr", "rtl"] as const)
    for (const inset of ["px", "css"])
      for (const [block, inline] of [
        ["start", "start"],
        ["end", "end"],
      ] as const)
        it(`flips and shifts a popover off the ${block} bars, ${inset}, ${dir}`, async () => {
          const query = {
            port: "Popover",
            block,
            inline,
            offset: block === "start" ? "60px" : "170px",
          };
          const page = await open(dir, { ...query, inset });
          await press(page);
          await assertClear(page, dir, withGutter(BARS, GUTTER));
          await page.close();
        }, 60_000);

  it("follows a bar that grows while a popup is open", async () => {
    const page = await open("ltr", {
      port: "Popover",
      inset: "px",
      offset: "350px",
    });
    await press(page);
    await assertClear(page, "ltr", withGutter(BARS, GUTTER));
    await page.locator("#grow").dispatchEvent("click");
    await assertClear(
      page,
      "ltr",
      withGutter({ ...BARS, blockEnd: 200 }, GUTTER),
    );
  }, 60_000);

  it("measures again when a custom property or the direction changes", async () => {
    const page = await open("ltr", {
      port: "Popover",
      inset: "css",
      offset: "350px",
    });
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
      document.documentElement.style.setProperty("--bar-height", "240px");
    });
    await press(page);
    await assertClear(
      page,
      "rtl",
      withGutter({ ...BARS, blockEnd: 240 }, GUTTER),
    );
  }, 60_000);

  it("keeps the outer bars where an inner provider names none", async () => {
    const page = await open("ltr", {
      port: "Popover",
      inset: "px",
      nested: "",
      offset: "240px",
    });
    await press(page);
    await assertClear(
      page,
      "ltr",
      withGutter({ ...BARS, blockEnd: 150 }, GUTTER),
    );
  }, 60_000);

  for (const dir of ["ltr", "rtl"] as const)
    it(`puts toasts inside the bars, ${dir}`, async () => {
      const toastGap = async (query: Record<string, string>) => {
        const page = await open(dir, query);
        await page.getByRole("button", { name: "Save" }).click();
        await page.getByRole("dialog", { name: "Saved" }).waitFor();
        const gap = await vi.waitFor(async () => {
          const settled = await popupViewportGaps(page, dir, "[role=dialog]");
          assert.isNotNull(settled);
          await page.waitForTimeout(300);
          assert.deepStrictEqual(
            await popupViewportGaps(page, dir, "[role=dialog]"),
            settled,
          );
          return settled ?? assert.fail();
        });
        await page.close();
        return gap;
      };
      const bare = await toastGap({ toast: "bottomEnd" });
      const end = await toastGap({ toast: "bottomEnd", inset: "css" });
      assert.strictEqual(end.blockEnd, BARS.blockEnd + bare.blockEnd);
      assert.strictEqual(end.inlineEnd, BARS.inlineEnd + bare.inlineEnd);
      const own = await toastGap({ toast: "bottomEnd", inset: "px", own: "" });
      assert.strictEqual(own.blockEnd, 7 + bare.blockEnd);
      assert.strictEqual(own.inlineEnd, 11 + bare.inlineEnd);
      const start = await toastGap({ toast: "topStart", inset: "px" });
      assert.strictEqual(start.blockStart, BARS.blockStart + GUTTER);
      assert.strictEqual(start.inlineStart, BARS.inlineStart + GUTTER);
    }, 60_000);
});
