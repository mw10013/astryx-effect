#!/usr/bin/env vpx
/**
 * Draws every case of parity/cases.ts with real Astryx and with
 * the port, screenshots each case's box on both pages, with the page's other
 * boxes hidden, and compares them pixel by pixel. A modal dialog's case draws
 * on a page of its own, and its screenshot is the whole viewport. A case with
 * a state gets it on its target first, the same way on both pages. Writes
 * `.parity/astryx/`, `.parity/effect/` and `.parity/summary.md`, prints each
 * case's result, and exits 1 when any case differs, beyond its expected
 * difference's `maxPixels` for one that lists it. Last, it opens the gallery and checks that
 * Escape closes each side's modal dialog there, though every other case draws
 * on the same page.
 *
 * Both pages apply the neutral theme's icons. `--icons marker` has each page
 * register one marker glyph for every name instead, so a port that draws
 * anything but the registry's glyph differs.
 *
 *   vp run parity
 *   vp run parity --icons marker
 *   vp run parity --only chart-   # just the cases whose id starts with it
 *
 * It starts its own Vite server on parity/vite.config.ts, so it
 * needs no dev server.
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import { chromium, type Locator, type Page } from "playwright";

import type { CaseState, ExpectedDiff, PointerState } from "#parity/cases.ts";

import { comparePng, describeDiff, differs } from "./lib/compare-png.ts";
import { parityServer } from "./lib/parity-server.ts";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".parity");
const SIDES = ["astryx", "effect"] as const;
const ICONS = ["neutral", "marker"] as const;
type Icons = (typeof ICONS)[number];
/** PARITY_SELF=1 draws the "effect" side with Astryx too, in its own page load. */
const source = (side: (typeof SIDES)[number]) =>
  process.env.PARITY_SELF === "1" ? "astryx" : side;

class PlaywrightError extends Schema.TaggedError<PlaywrightError>()(
  "PlaywrightError",
  { step: Schema.String, cause: Schema.Defect() },
) {
  override get message() {
    return `parity ${this.step}: ${String(this.cause)}`;
  }
}

const playwright = <A>(step: string, run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new PlaywrightError({ step, cause }),
  });

/** A parity page, with the run's `icons` query and any of its own. */
const pageUrl = (
  base: URL,
  file: string,
  query: Readonly<Record<string, string>> = {},
) => {
  const url = new URL(file, base);
  url.search = base.search;
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, value);
  }
  return url.href;
};

/** Opens one side's page once every case has drawn, and returns its case ids. */
const open = async (
  page: Page,
  base: URL,
  errors: string[],
  side: (typeof SIDES)[number],
) => {
  page.on("pageerror", (error) => errors.push(`${side}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${side}: ${message.text()}`);
  });
  await page.goto(pageUrl(base, `${source(side)}.html`));
  await page.waitForFunction(() => {
    const boxes = [...document.querySelectorAll("[data-case]")];
    return boxes.length > 0 && boxes.every((box) => box.childNodes.length > 0);
  });
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.$$eval("[data-case]", (boxes) =>
    boxes.map((box) => (box as HTMLElement).dataset.case ?? ""),
  );
  const expected = await page.$$eval("[data-expected-diff]", (boxes) =>
    boxes.map((box) => {
      const { case: id = "", expectedDiff = "" } = (box as HTMLElement).dataset;
      return [id, JSON.parse(expectedDiff) as ExpectedDiff] as const;
    }),
  );
  const modal = await page.evaluate(
    () => document.documentElement.dataset.modalCases ?? "",
  );
  return {
    ids,
    expected: new Map(expected),
    modal: modal.split(" ").filter(Boolean),
  };
};

/**
 * Opens one modal case on its own page and screenshots the viewport, once
 * the dialog shows. Each side moves focus into the dialog its own way, and
 * the kit keeps it there, so the screenshot hides the focus ring. Returns the
 * case's expected difference, which the main page, drawing no modal case,
 * does not list.
 */
const shootModal = async (
  page: Page,
  base: URL,
  side: (typeof SIDES)[number],
  id: string,
) => {
  await page.goto(pageUrl(base, `${source(side)}.html`, { case: id }));
  await page.getByRole("dialog").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({
    content: ":focus-visible { outline-style: none !important; }",
  });
  await page.screenshot({
    path: path.join(OUT, side, `${id}.png`),
    animations: "disabled",
  });
  const expected = await page
    .locator(`[data-case="${id}"]`)
    .evaluate((box) => (box as HTMLElement).dataset.expectedDiff ?? null);
  return expected === null ? null : (JSON.parse(expected) as ExpectedDiff);
};

/** The roles a state target can have, Astryx's or the port's. */
const CONTROLS = [
  "button",
  "checkbox",
  "link",
  "radio",
  "textbox",
  "combobox",
  "tab",
  "switch",
  "slider",
  "spinbutton",
  "row",
] as const;

/**
 * Puts a case's state on its target and returns the step that takes it off.
 * Focus comes from a key press then `focus()`, which Chromium shows as
 * `:focus-visible`, and two frames for the ring to paint: a screenshot taken
 * at once caught one side mid-repaint. A state that opens a popover, such as
 * a tooltip, centers its target first, so neither side places the popover
 * against the viewport's edge, then presses its `key` or right-clicks it, if
 * the state says so, and waits for it to show. The right click leaves the
 * pointer where it clicked, so taking the state off moves it to the page's
 * corner, off every case. Hover and active are forced through CDP, so no
 * pointer moves and no pointer handler runs; active keeps hover on, as a
 * mouse press does.
 */
const applyState = async (
  page: Page,
  box: Locator,
  state: CaseState | PointerState,
) => {
  if ("pointer" in state) return rest(page, box, state);
  const target = CONTROLS.map((role) =>
    box.getByRole(role, { name: state.target, exact: true }),
  ).reduce((all, one) => all.or(one));
  if (state.pseudo === "focus-visible") {
    await page.keyboard.press("Shift");
    if (state.opensPopover === true) {
      await target.evaluate((element) => {
        element.scrollIntoView({ block: "center" });
      });
    }
    await target.focus();
    if (state.key !== undefined) await page.keyboard.press(state.key);
    if (state.rightClick === true) await target.click({ button: "right" });
    if (state.opensPopover === true) {
      await page.waitForFunction(
        () => document.querySelector(":popover-open") !== null,
      );
    }
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    return async () => {
      if (state.key !== undefined || state.rightClick === true) {
        await page.keyboard.press("Escape");
      }
      if (state.rightClick === true) await page.mouse.move(0, 0);
      await target.blur();
    };
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  await cdp.send("DOM.getDocument");
  await target.evaluate((element) => {
    (globalThis as { parityTarget?: Element }).parityTarget = element;
  });
  const { result } = await cdp.send("Runtime.evaluate", {
    expression: "globalThis.parityTarget",
  });
  if (result.objectId === undefined) throw new Error("no state target");
  const { nodeId } = await cdp.send("DOM.requestNode", {
    objectId: result.objectId,
  });
  const force = (forcedPseudoClasses: string[]) =>
    cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses });
  await force(state.pseudo === "active" ? ["hover", "active"] : ["hover"]);
  return async () => {
    await force([]);
    await cdp.detach();
  };
};

/**
 * Moves the mouse to a point in the case's box, so each side's pointer
 * handlers run, waits for the popover it opens, if it does, and for two
 * frames, and returns the step that moves it to the page's corner, off every
 * case.
 */
const rest = async (page: Page, box: Locator, state: PointerState) => {
  const bounds = await box.boundingBox();
  if (bounds === null) throw new Error("no box to point at");
  await page.mouse.move(bounds.x + state.pointer.x, bounds.y + state.pointer.y);
  if (state.opensPopover === true) {
    await page.waitForFunction(
      () => document.querySelector(":popover-open") !== null,
    );
  }
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
  return async () => {
    await page.mouse.move(0, 0);
  };
};

/**
 * Shows one case's box alone, at the top of the page. A case's pixels hang on
 * where it sits on the page, so each draws in the same place whatever the
 * cases before it. They hang on what Chromium last painted there too: drawn
 * over the case before, a ring's edge pixel can come out a shade apart. So it
 * first paints a frame with every box hidden, then shows the case's box and
 * waits two frames for it to lay out and paint from scratch.
 */
const isolate = (page: Page, id: string) =>
  page.evaluate(async (only) => {
    const boxes = document.querySelectorAll<HTMLElement>("[data-case]");
    const paint = () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
    for (const box of boxes) box.hidden = true;
    await paint();
    for (const box of boxes) box.hidden = box.dataset.case !== only;
    await paint();
  }, id);

const shoot = async (page: Page, side: string, ids: readonly string[]) => {
  for (const id of ids) {
    await isolate(page, id);
    const box = page.locator(`[data-case="${id}"]`);
    const state = await box.getAttribute("data-state");
    const clear =
      state === null
        ? undefined
        : await applyState(
            page,
            box,
            JSON.parse(state) as CaseState | PointerState,
          );
    await box.screenshot({
      path: path.join(OUT, side, `${id}.png`),
      animations: "disabled",
    });
    await clear?.();
  }
};

/** Waits up to 2s for a locator to match `count` elements. */
const expectCount = (locator: Locator, count: number) =>
  playwright("count", () => locator.count()).pipe(
    Effect.repeat({
      until: (found) => found === count,
      schedule: Schedule.spaced("50 millis"),
    }),
    Effect.timeoutOption("2 seconds"),
    Effect.map(Option.isSome),
  );

/**
 * Opens each side's modal dialog in the gallery's first modal row, on a fresh
 * load each, and returns the sides whose dialog Escape left open. Another
 * case on the page that takes Escape keeps it from the modal.
 */
const galleryEscape = Effect.fn("Parity.galleryEscape")(function* (
  page: Page,
  base: URL,
  errors: string[],
) {
  page.on("pageerror", (error) => errors.push(`gallery: ${error.message}`));
  const stuck: string[] = [];
  for (const [index, side] of SIDES.entries()) {
    const open = page.getByRole("button", { name: "Open dialog", exact: true });
    const dialogs = page.getByRole("dialog");
    const before = yield* playwright("gallery", async () => {
      await page.goto(pageUrl(base, "gallery.html"));
      await open.first().waitFor();
      const count = await dialogs.count();
      await page
        .locator(".row")
        .filter({ has: open })
        .first()
        .locator(".side")
        .nth(index)
        .getByRole("button", { name: "Open dialog", exact: true })
        .click();
      return count;
    });
    yield* expectCount(dialogs, before + 1);
    yield* playwright("Escape", () => page.keyboard.press("Escape"));
    if (!(yield* expectCount(dialogs, before))) stuck.push(side);
  }
  return stuck;
});

const run = Effect.fn("Parity.run")(function* (
  icons: Icons,
  only: Option.Option<string>,
) {
  const picked = (ids: readonly string[]) =>
    Option.match(only, {
      onNone: () => ids,
      onSome: (prefix) => ids.filter((id) => id.startsWith(prefix)),
    });
  const fs = yield* FileSystem.FileSystem;
  const base = new URL(yield* parityServer);
  if (icons === "marker") base.searchParams.set("icons", icons);
  yield* fs.remove(OUT, { recursive: true, force: true });
  for (const side of SIDES)
    yield* fs.makeDirectory(path.join(OUT, side), { recursive: true });
  const browser = yield* Effect.acquireRelease(
    playwright("launch", () => chromium.launch()),
    (opened) => Effect.promise(() => opened.close()),
  );
  const errors: string[] = [];
  const shots = yield* playwright("shoot", async () => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const astryxPage = await context.newPage();
    const effectPage = await context.newPage();
    const astryxCases = await open(astryxPage, base, errors, "astryx");
    const effectCases = await open(effectPage, base, errors, "effect");
    const astryxModal = picked(astryxCases.modal);
    const effectModal = picked(effectCases.modal);
    await shoot(astryxPage, "astryx", picked(astryxCases.ids));
    await shoot(effectPage, "effect", picked(effectCases.ids));
    for (const id of astryxModal) {
      const expected = await shootModal(astryxPage, base, "astryx", id);
      if (expected !== null) astryxCases.expected.set(id, expected);
    }
    for (const id of effectModal)
      await shootModal(effectPage, base, "effect", id);
    return {
      page: astryxPage,
      expected: astryxCases.expected,
      astryxIds: [...picked(astryxCases.ids), ...astryxModal],
      effectIds: [...picked(effectCases.ids), ...effectModal],
    };
  });
  const { astryxIds, effectIds } = shots;
  const stuck = Option.isSome(only)
    ? undefined
    : yield* galleryEscape(shots.page, base, errors);

  const rows: string[] = [];
  let failed = errors.length > 0;
  for (const id of new Set([...astryxIds, ...effectIds])) {
    if (!astryxIds.includes(id) || !effectIds.includes(id)) {
      rows.push(
        `| ${id} | only on ${astryxIds.includes(id) ? "astryx" : "effect"} |`,
      );
      failed = true;
      continue;
    }
    const diff = yield* comparePng(
      path.join(OUT, "astryx", `${id}.png`),
      path.join(OUT, "effect", `${id}.png`),
    );
    const listed = shots.expected.get(id);
    const expected =
      listed?.platforms === undefined ||
      listed.platforms.some((platform) => platform === process.platform)
        ? listed
        : undefined;
    if (expected === undefined) {
      rows.push(`| ${id} | ${describeDiff(diff)} |`);
      if (differs(diff)) failed = true;
    } else if (!differs(diff)) {
      rows.push(`| ${id} | FAIL: listed as differing but the same |`);
      failed = true;
    } else if (diff.kind === "size" || diff.differing > expected.maxPixels) {
      rows.push(
        `| ${id} | FAIL: ${describeDiff(diff)}, over the ${String(expected.maxPixels)} expected: ${expected.reason} |`,
      );
      failed = true;
    } else {
      rows.push(
        `| ${id} | ${describeDiff(diff)}, expected: ${expected.reason} |`,
      );
    }
  }

  if (stuck !== undefined && stuck.length > 0) {
    rows.push(
      `| gallery Escape | FAIL: ${stuck.join(" and ")} modal stayed open |`,
    );
    failed = true;
  } else if (stuck !== undefined) {
    rows.push("| gallery Escape | closes both modals |");
  }

  const summary = [
    "| Case | Result |",
    "| --- | --- |",
    ...rows,
    ...(errors.length > 0 ? ["", "Page errors:", ...errors] : []),
  ].join("\n");
  yield* fs.writeFileString(path.join(OUT, "summary.md"), `${summary}\n`);
  yield* Console.log(summary);
  if (failed) process.exitCode = 1;
}, Effect.scoped);

Command.make(
  "parity",
  {
    icons: Flag.Literals("icons", ICONS).pipe(
      Flag.withDescription(
        "The glyphs both pages register: the neutral theme's, or a marker for every name",
      ),
      Flag.withDefault("neutral"),
    ),
    only: Flag.String("only").pipe(
      Flag.withDescription(
        "Draw only the cases whose id starts with this, and skip the gallery check",
      ),
      Flag.optional,
    ),
  },
  ({ icons, only }) => run(icons, only),
).pipe(
  Command.withDescription(
    "Screenshot every parity case with Astryx and with the port, and compare the pixels",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    ["ParityServerError", "PlaywrightError", "PngReadError", "PlatformError"],
    (error) =>
      Console.error(error.message).pipe(
        Effect.andThen(
          Effect.sync(() => {
            process.exitCode = 1;
          }),
        ),
      ),
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
