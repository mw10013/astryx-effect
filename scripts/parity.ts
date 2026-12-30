#!/usr/bin/env vpx
/**
 * Draws every case of parity/cases.ts with real Astryx and with the port,
 * screenshots each case's box on both pages, with the page's other boxes
 * hidden, and compares the two. A modal dialog's case draws on a page of its
 * own, and its screenshot is the whole viewport. A case with a state gets it
 * on its target first, the same way on both pages. A case that names a
 * viewport width draws, with the others at that width, on pages loaded at it.
 *
 * It draws each case with two sets of icons: the neutral theme's, and one
 * marker glyph registered for every name, so a port that draws a glyph some
 * other way than through the registry differs. It builds the pages once and
 * serves the build, and workers, each in a browser context of its own, take
 * the cases in slices. On Linux it starts no more workers than the memory
 * free at launch holds, so a run beside another one or a busy desktop slows
 * down instead of swapping.
 *
 * A pixel differs only when no pixel within one pixel of it on the other side
 * has its color (see `lib/compare-png.ts`), so anti-aliasing and a fraction
 * of a pixel's rounding match on any platform; a fill, a border or a glyph
 * that changed, went missing or moved two pixels differs. A case whose
 * difference its `expectedDiff` covers is reported with its reason. One that
 * matches is reported as a note, since a difference can show on one platform's
 * fonts and not another's: remove the declaration once it matches on each.
 *
 * By default it draws only the cases the branch's changes can reach: the
 * files it changes against its merge base with origin/main, committed or
 * not. The build's module graph traces each changed file under `src/` and
 * `parity/components/` to the component folders that import it, and a case
 * runs when its own folder, or the folder of any node kind it draws, is one
 * of them. A change the graph can't trace, such as the harness,
 * `parity/shared`, a top-level parity file, a config or the lockfile, draws
 * every case; one no parity page reads, such as the site or a test, draws
 * none. `--all` draws every case, for a dependency upgrade or a release.
 *
 * Writes `.parity/<icons>/astryx/`, `.parity/<icons>/effect/` and
 * `.parity/summary.md`, prints the cases that differ, and exits 1 when any
 * case differs in a way no `expectedDiff` covers.
 *
 *   vp run parity
 *   vp run parity --all
 *   vp run parity --only chart-   # the cases whose id starts with it, in any case
 *   vp run parity --only Chart    # or whose component it names; none fails
 *   vp run parity --only Typeahead,Tokenizer   # the cases of each name
 *
 * It needs no dev server.
 */
import os from "node:os";
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { type Browser, chromium, type Locator, type Page } from "playwright";

import type { CaseState, PointerState, PseudoState } from "#parity/cases.ts";
import { decodeCases, decodeState } from "#parity/wire.ts";

import { reportFailure } from "./lib/cli.ts";
import { comparePng, describeDiff, differs } from "./lib/compare-png.ts";
import {
  branchScope,
  reach,
  Reach,
  Scope,
  selectOnly,
  UPSTREAM,
} from "./lib/parity-scope.ts";
import { parityBuild } from "./lib/parity-server.ts";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".parity");
const SIDES = ["astryx", "effect"] as const;
type Side = (typeof SIDES)[number];
const ICONS = ["neutral", "marker"] as const;
type Icons = (typeof ICONS)[number];
/** PARITY_SELF=1 draws the "effect" side with Astryx too, in its own page load. */
const source = (side: Side) =>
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

/**
 * About what one worker's two pages take, and what the browser and the rest
 * of the machine keep, measured on a full run: 6.5 GB at 12 workers, 3.9 GB
 * at 6, 3.0 GB at 4.
 */
const WORKER_MB = 450;
const RESERVED_MB = 2048;

/**
 * A worker's pages cost about the same however few cases it draws, and a
 * small run's time is mostly its build: a 69-case run on 4 workers peaks at
 * 1.8 GB, on 12 at 4.1 GB, in about the same time.
 */
const CASES_PER_WORKER = 20;

/**
 * One worker per CPU, as many as the free memory holds. Only Linux reports
 * the memory a run can take as free (`MemAvailable`); macOS reports free
 * pages alone, far less, so it gets one per CPU.
 */
const defaultWorkers = () => {
  const cpus = os.availableParallelism();
  if (process.platform !== "linux") return cpus;
  const fits = Math.floor((os.freemem() / 2 ** 20 - RESERVED_MB) / WORKER_MB);
  return Math.max(1, Math.min(cpus, fits));
};

/** A parity page, with its icons and the cases it draws. */
const pageUrl = (
  base: URL,
  file: string,
  query: Readonly<Record<string, string>> = {},
) => {
  const url = new URL(file, base);
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, value);
  }
  return url.href;
};

/** Listens for a page's errors, each named for its side. */
const watchErrors = (page: Page, errors: string[], label: string) => {
  page.on("pageerror", (error) => errors.push(`${label}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${label}: ${message.text()}`);
  });
};

/**
 * How long a page may take to draw its cases. The first load has the Vite
 * server transform every case's modules, which passes 30 s on a busy machine.
 */
const PAGE_LOAD_MS = 120_000;

/** The viewport a case's pages load at when it names none. */
const VIEWPORT = { width: 1280, height: 800 } as const;

/**
 * Every case's id, its expected differences, which ones are modal, and the
 * viewport width each names.
 */
const listCases = async (page: Page, base: URL) => {
  await page.goto(pageUrl(base, "astryx.html", { cases: "" }));
  await page.waitForFunction(
    () => document.documentElement.dataset.cases,
    undefined,
    { timeout: PAGE_LOAD_MS },
  );
  return page.evaluate(() => document.documentElement.dataset.cases);
};

/**
 * A popover that CSS anchor positioning places, as Astryx's layers are, is
 * `position: absolute` rather than `fixed`, on both pages. Chromium on macOS
 * draws text in a fixed top-layer box at a fractional x apart from the same
 * box absolute there, a fraction of a pixel no one sees, and the kit's
 * tooltips and cards are absolute. On the unscrolled page, the two are the
 * same box in the same place. The kit's own popovers keep their position.
 */
const ABSOLUTE_POPOVERS =
  ':popover-open[style*="position-anchor"] { position: absolute !important; }';

/** Opens one side's page on its cases, once every case has drawn. */
const open = async (page: Page, url: string) => {
  await page.goto(url);
  try {
    await page.waitForFunction(
      () => {
        const boxes = [...document.querySelectorAll("[data-case]")];
        return (
          boxes.length > 0 && boxes.every((box) => box.childNodes.length > 0)
        );
      },
      undefined,
      { timeout: PAGE_LOAD_MS },
    );
  } catch (cause) {
    const empty = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-case]")]
        .filter((box) => box.childNodes.length === 0)
        .map((box) => box.dataset.case ?? "?"),
    );
    throw new Error(
      `${new URL(url).pathname} did not draw within ${String(PAGE_LOAD_MS / 1000)} s; empty cases: ${empty.join(", ") || "no case boxes"}`,
      { cause },
    );
  }
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: ABSOLUTE_POPOVERS });
};

/**
 * Waits until no finite animation has run for three frames. A popover that
 * opens while a dialog slides in can flip sides once the dialog lands, and
 * replay its entrance on the new side.
 */
const quiet = (page: Page) =>
  page.evaluate(async () => {
    for (let still = 0; still < 3;) {
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      const running = document
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getTiming().iterations !== Infinity,
        );
      still = running ? 0 : still + 1;
    }
  });

/**
 * Opens one modal case on its own page and screenshots the viewport, once
 * the dialog shows and the page is still. Each side moves focus into the
 * dialog its own way, and the kit keeps it there, so the screenshot hides the
 * focus ring.
 */
const shootModal = async (page: Page, url: string) => {
  await page.goto(url);
  await page.getByRole("dialog").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({
    content: `:focus-visible { outline-style: none !important; } ${ABSOLUTE_POPOVERS}`,
  });
  await quiet(page);
  return page.screenshot({ animations: "disabled" });
};

/** The roles a state target can have, Astryx's or the port's. */
const CONTROLS = [
  "button",
  "checkbox",
  "separator",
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

/** The control of one of `CONTROLS`' roles that `name` names, in `scope`. */
const control = (scope: Page | Locator, name: string) =>
  CONTROLS.map((role) => scope.getByRole(role, { name, exact: true })).reduce(
    (all, one) => all.or(one),
  );

const twoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );

/**
 * Notes which popovers and modals are open, and returns the wait for one more.
 * A case drawn earlier on the page can leave one open in its hidden box, so
 * waiting for any would end before this case's opens.
 */
const watchOpening = async (page: Page) => {
  const before = await page.evaluateHandle(
    () => new Set(document.querySelectorAll(":popover-open, :modal")),
  );
  return async () => {
    await page.waitForFunction(
      (open) =>
        [...document.querySelectorAll(":popover-open, :modal")].some(
          (element) => !open.has(element),
        ),
      before,
    );
    await before.dispose();
  };
};

/**
 * Puts a case's state on its target and returns the step that takes it off.
 * Focus comes from a key press then `focus()`, which Chromium shows as
 * `:focus-visible`, and two frames for the ring to paint: a screenshot taken
 * at once caught one side mid-repaint. A state that opens a popover, such as
 * a tooltip, centers its target first, so neither side places the popover
 * against the viewport's edge, then presses its `key` or right-clicks it, if
 * the state says so, and waits for it to show. The right click leaves the
 * pointer where it clicked, so taking the state off moves it to the page's
 * corner, off every case. A `focusInside` control then takes focus, wherever
 * the popover draws. Taking the state off waits for a modal dialog to close:
 * Astryx's drawer closes after it slides out, and until then the page is
 * inert, so the next case's focus would drop. Hover and active are forced
 * through CDP, so no pointer moves and no pointer handler runs. Hover goes on
 * the target and each of its ancestors in the case, as a pointer on it hovers
 * each of them, and active on the target alone, with hover, as a mouse press
 * keeps it: Astryx draws some presses from a press handler, which a forced
 * `:active` runs on no element, so forcing it on the ancestors would light
 * only the port's.
 */
const applyState = async (
  page: Page,
  box: Locator,
  state: CaseState | PointerState,
) => {
  if ("pointer" in state) return rest(page, box, state);
  const target = control(box, state.target);
  if (state.pseudo === "focus-visible") {
    await page.keyboard.press("Shift");
    if (state.opensPopover === true) {
      await target.evaluate((element) => {
        element.scrollIntoView({ block: "center" });
      });
    }
    const opened =
      state.opensPopover === true ? await watchOpening(page) : undefined;
    await target.focus();
    if (state.key !== undefined) await page.keyboard.press(state.key);
    if (state.rightClick === true) await target.click({ button: "right" });
    await opened?.();
    if (state.focusInside !== undefined) {
      await page.keyboard.press("Shift");
      await control(page, state.focusInside).focus();
    }
    await twoFrames(page);
    return async () => {
      if (state.key !== undefined || state.rightClick === true) {
        await page.keyboard.press("Escape");
      }
      if (state.rightClick === true) await page.mouse.move(0, 0);
      await target.blur();
      await page.waitForFunction(
        () => document.querySelector(":modal") === null,
      );
    };
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  await target.evaluate((element: HTMLElement) => {
    for (
      let node: HTMLElement | null = element;
      node !== null && node.dataset.case === undefined;
      node = node.parentElement
    ) {
      node.dataset.parityHover = node === element ? "target" : "";
    }
  });
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: "[data-parity-hover]",
  });
  const { nodeId: targetId } = await cdp.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: '[data-parity-hover="target"]',
  });
  await target.evaluate(() => {
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-parity-hover]",
    )) {
      delete node.dataset.parityHover;
    }
  });
  const force = (pseudo: PseudoState | undefined) =>
    Promise.all(
      nodeIds.map((nodeId) =>
        cdp.send("CSS.forcePseudoState", {
          nodeId,
          forcedPseudoClasses:
            pseudo === undefined
              ? []
              : pseudo === "active" && nodeId === targetId
                ? ["hover", "active"]
                : ["hover"],
        }),
      ),
    );
  await force(state.pseudo);
  return async () => {
    await force(undefined);
    await cdp.detach();
  };
};

/**
 * Moves the mouse to a point in the case's box, so each side's pointer
 * handlers run, waits for the popover it opens, if it does, and for two
 * frames, and returns the step that moves it to the page's corner, off every
 * case. Once a popover opens, the mouse steps a pixel away and back, as a
 * hand does: Astryx's chart places its tooltip from the size it has at the
 * pointer event, which can come before its content draws.
 */
const rest = async (page: Page, box: Locator, state: PointerState) => {
  const bounds = await box.boundingBox();
  if (bounds === null) throw new Error("no box to point at");
  const x = bounds.x + state.pointer.x;
  const y = bounds.y + state.pointer.y;
  const opened =
    state.opensPopover === true ? await watchOpening(page) : undefined;
  await page.mouse.move(x, y);
  if (opened !== undefined) {
    await opened();
    await twoFrames(page);
    await page.mouse.move(x + 1, y);
    await page.mouse.move(x, y);
  }
  await twoFrames(page);
  return async () => {
    await page.mouse.move(0, 0);
  };
};

/**
 * Shows one case's box alone, at the top of the page, so each draws in the
 * same place whatever the cases before it, and returns its state.
 */
const isolate = (page: Page, id: string) =>
  page.evaluate((only) => {
    let state: string | undefined;
    for (const box of document.querySelectorAll<HTMLElement>("[data-case]")) {
      box.hidden = box.dataset.case !== only;
      if (!box.hidden) state = box.dataset.state;
    }
    return state;
  }, id);

/**
 * Waits for every finite animation and transition to finish, has each open
 * popover paint afresh where it now sits, and waits two frames for the case to
 * lay out and paint. A popover keeps the raster it got where it first painted,
 * so one moved into place after opening drew its text a fraction of a pixel
 * apart from run to run.
 */
const settle = (page: Page) =>
  page.evaluate(async () => {
    // A scroll-driven animation never finishes, and the screenshot would
    // cancel it, so its look at this scroll position becomes the element's own.
    // A box just shown has its scroll timeline two frames later.
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    for (const animation of document.getAnimations()) {
      if (animation.timeline === document.timeline) continue;
      animation.commitStyles();
      animation.cancel();
    }
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished.catch(() => undefined)),
    );
    // A modal dialog isn't repainted above: an element with `will-change`
    // keeps the raster it got while it slid in until the hint goes.
    for (const layer of document.querySelectorAll<HTMLElement>("*")) {
      if (getComputedStyle(layer).willChange !== "auto") {
        layer.style.willChange = "auto";
      }
    }
    for (const popover of document.querySelectorAll<HTMLElement>(
      ":popover-open",
    )) {
      const { display } = popover.style;
      popover.style.display = "none";
      // oxlint-disable-next-line typescript/no-meaningless-void-operator -- reading offsetHeight forces a reflow
      void popover.offsetHeight;
      popover.style.display = display;
    }
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  });

const shoot = Effect.fn("Parity.shoot")(function* (page: Page, id: string) {
  const raw = yield* playwright("isolate", () => isolate(page, id));
  const box = page.locator(`[data-case="${id}"]`);
  if (raw !== undefined) {
    const state = yield* decodeState(raw);
    yield* Effect.acquireRelease(
      playwright("apply state", () => applyState(page, box, state)),
      (clear) =>
        Effect.promise(async () => {
          await clear?.();
        }),
    );
  }
  return yield* playwright("screenshot", async () => {
    await settle(page);
    return box.screenshot({ animations: "disabled" });
  });
}, Effect.scoped);

/** One worker's cases, which all load at one viewport width. */
interface Slice {
  readonly icons: Icons;
  readonly viewport: number;
  readonly ids: readonly string[];
  readonly modal: readonly string[];
}

interface Shot {
  readonly icons: Icons;
  readonly id: string;
  readonly astryx: Buffer;
  readonly effect: Buffer;
}

/**
 * One worker's share: its cases on both sides, in a context of its own at
 * their viewport's width, the modal ones each on a fresh load.
 */
const work = Effect.fn("Parity.work")(function* (
  browser: Browser,
  base: URL,
  errors: string[],
  { icons, viewport, ids, modal }: Slice,
) {
  // Closing the context closes all its pages, including a partially built pair.
  const context = yield* Effect.acquireRelease(
    playwright("context", () =>
      browser.newContext({ viewport: { ...VIEWPORT, width: viewport } }),
    ),
    (context) => Effect.promise(() => context.close()),
  );
  const pageFor = Effect.fnUntraced(function* (side: Side) {
    const page = yield* playwright(side, () => context.newPage());
    watchErrors(page, errors, side);
    if (ids.length > 0)
      yield* playwright("open", () =>
        open(
          page,
          pageUrl(base, `${source(side)}.html`, {
            icons,
            cases: ids.join(","),
          }),
        ),
      );
    return page;
  });
  const astryx = yield* pageFor("astryx");
  const effect = yield* pageFor("effect");
  const shots: Shot[] = [];
  for (const id of ids) {
    shots.push({
      icons,
      id,
      astryx: yield* shoot(astryx, id),
      effect: yield* shoot(effect, id),
    });
  }
  for (const id of modal) {
    const capture = (page: Page, side: Side) =>
      playwright("modal", () =>
        shootModal(
          page,
          pageUrl(base, `${source(side)}.html`, { icons, cases: id }),
        ),
      );
    shots.push({
      icons,
      id,
      astryx: yield* capture(astryx, "astryx"),
      effect: yield* capture(effect, "effect"),
    });
  }
  return shots;
}, Effect.scoped);

/** Deals `items` round robin into `count` slices, so slow neighbors spread. */
const deal = <A>(items: readonly A[], count: number) =>
  Array.from({ length: count }, (_, slice) =>
    items.filter((_, index) => index % count === slice),
  );

const ALL_HINT = `Run \`vp run parity --all\` to draw every case, as for a dependency upgrade or a release.`;

type Listed = Effect.Success<ReturnType<typeof decodeCases>>[number];

/**
 * Says which cases a scoped run draws and why: each folder whose cases run,
 * with the changed files its own code reaches, or the reached folders whose
 * kinds its cases draw.
 */
const describeReach = (
  folders: ReadonlyMap<string, readonly string[]>,
  cases: readonly Listed[],
  total: number,
) => {
  const byFolder = Map.groupBy(cases, ({ folders: [own] }) => own ?? "");
  return [
    `Drawing ${String(cases.length)} of ${String(total)} cases, in ${String(byFolder.size)} folders:`,
    ...[...byFolder]
      .toSorted(([a], [b]) => a.localeCompare(b))
      .map(([folder, group]) => {
        const reached = folders.get(folder);
        const why =
          reached === undefined
            ? `draws ${[...new Set(group.flatMap((item) => item.folders.filter((other) => folders.has(other))))].join(", ")}`
            : `reaches ${reached.join(", ")}`;
        return `  ${folder}: ${String(group.length)} cases, ${why}`;
      }),
  ];
};

const run = Effect.fn("Parity.run")(function* (
  only: Option.Option<string>,
  all: boolean,
  workers: number,
) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.remove(OUT, { recursive: true, force: true });
  const scope: Scope = all
    ? Scope.Everything({ reason: "--all" })
    : Option.isSome(only)
      ? Scope.Everything({ reason: `--only ${only.value}` })
      : yield* branchScope;
  if (scope._tag === "Changed" && scope.traced.length === 0) {
    yield* Console.log(
      [
        scope.files.length === 0
          ? `No change against ${UPSTREAM} (merge base ${scope.base.slice(0, 7)}): no case to draw.`
          : `No change against ${UPSTREAM} (merge base ${scope.base.slice(0, 7)}) reaches a parity page, so no case to draw. Changed: ${scope.files.join(", ")}.`,
        ALL_HINT,
      ].join("\n"),
    );
    return;
  }
  const build = yield* parityBuild(path.join(OUT, "pages"));
  const base = new URL(build.base);
  const reached =
    scope._tag === "Changed"
      ? reach(build.graph, scope.traced)
      : Reach.Everything({ reason: scope.reason });
  const browser = yield* Effect.acquireRelease(
    playwright("launch", () => chromium.launch()),
    (opened) => Effect.promise(() => opened.close()),
  );
  const errors: string[] = [];
  const listed = yield* Effect.acquireUseRelease(
    playwright("page", () => browser.newPage()),
    (page) =>
      playwright("list", () => listCases(page, base)).pipe(
        Effect.flatMap(decodeCases),
      ),
    (page) => Effect.promise(() => page.close()),
  );
  const cases = Option.isSome(only)
    ? yield* selectOnly(only.value, listed)
    : listed.filter((item) =>
        Reach.$match(reached, {
          Everything: () => true,
          Folders: ({ folders }) =>
            item.folders.some((folder) => folders.has(folder)),
        }),
      );
  const scopeLines = Reach.$match(reached, {
    Everything: ({ reason }) =>
      Option.isSome(only)
        ? [
            `Drawing ${String(cases.length)} cases: their id starts with a name in ${only.value}, or their component is one, in any case.`,
          ]
        : [`Drawing every case: ${reason}.`],
    Folders: ({ folders }) => [
      ...describeReach(folders, cases, listed.length),
      ALL_HINT,
    ],
  });
  yield* Console.log(scopeLines.join("\n"));
  if (cases.length === 0) return;
  const expected = new Map(
    cases.flatMap(({ id, expectedDiff }) =>
      expectedDiff === null ||
      (expectedDiff.linuxMaxPixels !== undefined &&
        process.platform !== "linux")
        ? []
        : [[id, expectedDiff] as const],
    ),
  );
  // The cases at the default viewport spread over every worker. The few at a
  // width of their own share one page per side and icon set, one load each.
  const byViewport = Map.groupBy(
    cases,
    ({ viewport }) => viewport ?? VIEWPORT.width,
  );
  const used = Math.min(
    workers,
    Math.max(1, Math.ceil(cases.length / CASES_PER_WORKER)),
  );
  const slices = ICONS.flatMap((icons) =>
    [...byViewport].flatMap(([viewport, group]) => {
      const count = viewport === VIEWPORT.width ? used : 1;
      const inline = deal(
        group.filter((item) => !item.isModal).map(({ id }) => id),
        count,
      );
      const modal = deal(
        group.filter((item) => item.isModal).map(({ id }) => id),
        count,
      );
      return inline.map((ids, slice): Slice => ({
        icons,
        viewport,
        ids,
        modal: modal[slice] ?? [],
      }));
    }),
  );
  const batches = yield* Effect.forEach(
    slices,
    (slice) => work(browser, base, errors, slice),
    { concurrency: used },
  );

  const rows: string[] = [];
  let failed = errors.length > 0;
  let notes = 0;
  for (const shot of batches.flat()) {
    const files = Object.fromEntries(
      SIDES.map((side) => [
        side,
        path.join(OUT, shot.icons, side, `${shot.id}.png`),
      ]),
    ) as Record<Side, string>;
    for (const side of SIDES) {
      yield* fs.makeDirectory(path.dirname(files[side]), { recursive: true });
      yield* fs.writeFile(files[side], shot[side]);
    }
    const diff = yield* comparePng(
      { file: files.astryx, png: shot.astryx },
      { file: files.effect, png: shot.effect },
    );
    const name = shot.icons === "neutral" ? shot.id : `${shot.id} (marker)`;
    const { reason, linuxMaxPixels } = expected.get(shot.id) ?? {};
    const isWithinLimit =
      linuxMaxPixels === undefined ||
      (diff.kind === "pixels" && diff.differing <= linuxMaxPixels);
    if (reason !== undefined && !differs(diff)) {
      rows.push(`| ${name} | note: declared but matches here: ${reason} |`);
      notes += 1;
    } else if (reason !== undefined && isWithinLimit) {
      rows.push(`| ${name} | differs, expected: ${reason} |`);
    } else if (differs(diff)) {
      rows.push(`| ${name} | FAIL: ${describeDiff(diff)} |`);
      failed = true;
    }
  }

  const summary = [
    ...scopeLines,
    "",
    `${String(cases.length)} cases, each with both icon sets, on ${String(used)} workers: ${failed ? "FAIL" : "pass"}${notes > 0 ? `, ${String(notes)} notes` : ""}`,
    ...(notes > 0
      ? [
          "A note is a declared difference that matches on this machine. Remove its declaration once it matches on every platform.",
        ]
      : []),
    "",
    "| Case | Result |",
    "| --- | --- |",
    ...rows.toSorted(),
    ...(errors.length > 0 ? ["", "Page errors:", ...errors] : []),
  ].join("\n");
  yield* fs.writeFileString(path.join(OUT, "summary.md"), `${summary}\n`);
  yield* Console.log(summary);
  if (failed) process.exitCode = 1;
}, Effect.scoped);

Command.make(
  "parity",
  {
    only: Flag.String("only").pipe(
      Flag.withDescription(
        "Draw only the cases whose id starts with one of these comma-separated names, or whose component one names, ignoring case, whatever the branch changes. Fails when a name matches no case",
      ),
      Flag.optional,
    ),
    all: Flag.Boolean("all").pipe(
      Flag.withDescription(
        "Draw every case, not only those the branch's changes reach: for a dependency upgrade or a release",
      ),
      Flag.withDefault(false),
    ),
    workers: Flag.Int("workers").pipe(
      Flag.withDescription(
        "The most browser contexts that draw cases at once, one per 20 cases at most. Defaults to one per CPU, on Linux as many as the free memory holds",
      ),
      Flag.withDefault(defaultWorkers()),
    ),
  },
  ({ only, all, workers }) => run(only, all, workers),
).pipe(
  Command.withDescription(
    "Screenshot the parity cases the branch's changes reach, or every case, with Astryx and with the port, and compare them",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    [
      "SchemaError",
      "GitError",
      "NoCaseMatchesError",
      "ParityServerError",
      "PlaywrightError",
      "PngReadError",
      "PlatformError",
    ],
    reportFailure,
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
