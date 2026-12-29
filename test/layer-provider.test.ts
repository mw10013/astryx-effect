import { assert, describe, it, vi } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("layer-provider");

const VIEWPORT = { width: 600, height: 900 };
const GUTTER = 16;
const BARS = { blockStart: 50, blockEnd: 90, inlineStart: 120, inlineEnd: 60 };

const open = async (dir: "ltr" | "rtl", query: Record<string, string>) => {
  const page = await newPage({ viewport: VIEWPORT, reducedMotion: "reduce" });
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

/** Pixels between what the open popups draw and each edge of the viewport. */
const gaps = (page: Page, dir: "ltr" | "rtl", selector = ":popover-open") =>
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
      const gap = await gaps(page, dir, selector);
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
      const page = await open("ltr", { port, end: "62px", inset: "css" });
      await show(page);
      await assertClear(page, "ltr", clear);
      const bare = await open("ltr", { port, end: "62px" });
      await show(bare);
      await vi.waitFor(async () => {
        const gap = await gaps(bare, "ltr");
        assert.isNotNull(gap);
        assert.isFalse(isClearOf(gap, clear), JSON.stringify(gap));
      });
      await page.close();
      await bare.close();
    }, 60_000);
  }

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
          const settled = await gaps(page, dir, "[role=dialog]");
          assert.isNotNull(settled);
          await page.waitForTimeout(300);
          assert.deepStrictEqual(
            await gaps(page, dir, "[role=dialog]"),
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
