import { assert, beforeAll, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { type Browser, chromium } from "playwright";

import { openCase, openTab } from "#scripts/lib/parity-page.ts";

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
  return () => browser.close();
}, 60_000);

const open = Effect.fnUntraced(function* (body: string, isModal?: boolean) {
  const tab = yield* openTab(browser, new URL("http://parity.test/"));
  yield* Effect.promise(() =>
    tab.page.route("**/*", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><body>${body}</body>`,
      }),
    ),
  );
  yield* openCase(tab, "effect", "neutral", {
    id: "x",
    isModal: isModal === true,
    viewport: null,
  });
  return tab;
});

it.effect(
  "moves the pointer after a handler that attaches late",
  () =>
    Effect.gen(function* () {
      const { page } = yield* open(`
        <div data-case="x" data-state='{"pointer":{"x":10,"y":10}}'
          style="width:100px;height:100px">chart</div>
        <script>
          window.requestAnimationFrame = (run) =>
            setTimeout(() => run(performance.now()), 250);
          const box = document.querySelector("[data-case]");
          requestAnimationFrame(() => {
            box.addEventListener("pointermove", () => box.dataset.moved = "");
          });
        </script>`);
      const moved = yield* Effect.promise(() =>
        page.locator("[data-moved]").count(),
      );
      assert.strictEqual(moved, 1);
    }),
  { timeout: 15_000 },
);

it.effect(
  "says a popover that opens empty never showed",
  () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        open(`
          <div data-case="x"
            data-state='{"pseudo":"focus-visible","target":"Open","key":"Enter","opensPopover":true}'>
            <button popovertarget="p">Open</button>
          </div>
          <div id="p" popover style="padding:0;border:0"></div>`),
      );
      assert.strictEqual(error._tag, "StateNotReachedError");
      assert.strictEqual(
        error.message,
        "effect never reached its state: open popover",
      );
    }),
  { timeout: 15_000 },
);

it.effect(
  "reaches a modal case whose dialog is a popover",
  () =>
    // As the port draws one: nothing on the page matches `:modal`.
    open(
      `<div data-case="x">
        <div id="d" popover="manual">
          <div role="dialog" aria-modal="true">Title</div>
        </div>
      </div>
      <script>document.querySelector("#d").showPopover();</script>`,
      true,
    ),
  { timeout: 15_000 },
);

it.effect("repaints the focused control in light on the same page", () =>
  Effect.gen(function* () {
    const tab = yield* open(`
      <style>
        button { background-color: black; transition: background-color 2s linear }
        html[data-theme="light"] { color-scheme: light }
        html[data-theme="light"] button { background-color: magenta }
      </style>
      <div data-case="x" data-state='{"pseudo":"focus-visible","target":"Save"}'>
        <button>Save</button><input value="Draft">
      </div>
      <script>document.documentElement.dataset.theme = "dark"; console.error("dark only")</script>`);
    const { captured, errors } = yield* openCase(
      tab,
      "effect",
      "neutral",
      {
        id: "x",
        isModal: false,
        viewport: null,
      },
      "light",
    );
    assert.deepStrictEqual(errors, []);
    assert.isFalse(captured.dark);
    assert.strictEqual(
      yield* Effect.promise(() =>
        tab.page
          .locator("button")
          .evaluate((button) => getComputedStyle(button).backgroundColor),
      ),
      "rgb(255, 0, 255)",
    );
    assert.deepStrictEqual(
      captured.extras.flatMap(({ field }) => (field ? [field.text] : [])),
      ["Draft"],
    );
    assert.isTrue(
      yield* Effect.promise(() =>
        tab.page.evaluate(
          () =>
            document.documentElement.dataset.theme === "light" &&
            document.activeElement?.matches("button:focus-visible") === true,
        ),
      ),
    );
  }),
);
