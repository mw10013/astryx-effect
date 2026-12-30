import { assert, beforeAll, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { type Browser, chromium } from "playwright";

import { openCase, openTab } from "#scripts/lib/parity-page.ts";

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
  return () => browser.close();
}, 60_000);

/** Opens one case on a page that is `body`, and returns its tab. */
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
      // Each of the page's frames takes 250 ms, far longer than the calls
      // between the load and the pointer's move, so only waiting for frames
      // is enough.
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
