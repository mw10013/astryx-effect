import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type { Browser, CDPSession, Locator, Page } from "playwright";

import type { CaseState, PointerState, PseudoState } from "#parity/cases.ts";
import { decodeState } from "#parity/wire.ts";

import { capture } from "./parity-facts/snapshot.ts";

export type Theme = "dark" | "light";
export type Side = "astryx" | "effect";
export type Icons = "neutral" | "marker";

/** The viewport a case's pages load at when it names none. */
export const VIEWPORT = { width: 1280, height: 800 } as const;

const DELAY_MS = 900;
const POPOVER_MS = 4000;
const QUIET_MS = 6000;

/** PARITY_SELF=1 draws the "effect" side with Astryx too, in its own page load. */
const source = (side: Side) =>
  process.env.PARITY_SELF === "1" ? "astryx" : side;

export class PlaywrightError extends Schema.TaggedError<PlaywrightError>()(
  "PlaywrightError",
  { step: Schema.String, cause: Schema.Defect() },
) {
  override get message() {
    return `parity ${this.step}: ${String(this.cause)}`;
  }
}

export const playwright = <A>(step: string, run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new PlaywrightError({ step, cause }),
  });

export const Step = Schema.Literals([
  "load",
  "find target",
  "open popover",
  "quiet",
  "capture",
]);
export type Step = typeof Step.Type;

export class StateNotReachedError extends Schema.TaggedError<StateNotReachedError>()(
  "StateNotReachedError",
  {
    id: Schema.String,
    side: Schema.Literals(["astryx", "effect"]),
    icons: Schema.Literals(["neutral", "marker"]),
    step: Step,
    cause: Schema.Defect(),
  },
) {
  override get message() {
    return `${this.side} never reached its state: ${this.step}`;
  }
}

export interface Tab {
  readonly page: Page;
  readonly cdp: CDPSession;
  readonly base: URL;
  readonly errors: string[];
}

export const openTab = Effect.fn("ParityPage.openTab")(function* (
  browser: Browser,
  base: URL,
) {
  // Closing the context closes its page.
  const context = yield* Effect.acquireRelease(
    playwright("context", () => browser.newContext({ viewport: VIEWPORT })),
    (opened) => Effect.promise(() => opened.close()),
  );
  const page = yield* playwright("page", () => context.newPage());
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const cdp = yield* playwright("devtools session", async () => {
    const session = await context.newCDPSession(page);
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    return session;
  });
  return { page, cdp, base, errors } satisfies Tab;
});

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
      new Promise<void>((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            resolve();
          }),
        );
      }),
  );

/**
 * Waits for a popover that shows something: one can be open and still empty,
 * before its content draws.
 */
const popoverShows = (page: Page) =>
  page.waitForFunction(
    () =>
      [...document.querySelectorAll(":popover-open, :modal")].some((layer) =>
        [layer, ...layer.querySelectorAll("*")].some((element) => {
          const { width, height } = element.getBoundingClientRect();
          return width > 4 && height > 4;
        }),
      ),
    undefined,
    { timeout: POPOVER_MS },
  );

/**
 * Waits until no finite animation has run for three frames. A popover that
 * opens while a dialog slides in can flip sides once the dialog lands, and
 * replay its entrance on the new side.
 */
const quiet = async (page: Page) => {
  const isStill = await page.evaluate(async (limit) => {
    const start = performance.now();
    for (let still = 0; still < 3;) {
      if (performance.now() - start >= limit) return false;
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      const running = document
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            animation.timeline === document.timeline &&
            animation.effect?.getTiming().iterations !== Infinity,
        );
      still = running ? 0 : still + 1;
    }
    for (const animation of document.getAnimations()) {
      const timing = animation.effect?.getComputedTiming();
      if (
        animation.timeline === document.timeline &&
        timing?.iterations === Infinity
      ) {
        animation.pause();
        animation.currentTime =
          (timing.delay ?? 0) + Number(timing.duration) / 4;
      }
    }
    return true;
  }, QUIET_MS);
  if (!isStill) {
    throw new Error(`still animating after ${String(QUIET_MS / 1000)} s`);
  }
};

/**
 * Forces hover or active through CDP, so no pointer moves and no pointer
 * handler runs. Hover goes on the target and each of its ancestors in the
 * case, as a pointer on it hovers each of them, and active on the target
 * alone, with hover, as a mouse press keeps it: Astryx draws some presses
 * from a press handler, which a forced `:active` runs on no element, so
 * forcing it on the ancestors would light only the port's.
 */
const forcePseudo = async (
  cdp: CDPSession,
  target: Locator,
  pseudo: PseudoState,
) => {
  await target.evaluate((element: HTMLElement) => {
    for (
      let node: HTMLElement | null = element;
      node !== null && node.dataset.case === undefined;
      node = node.parentElement
    ) {
      node.dataset.parityHover = node === element ? "target" : "";
    }
  });
  const { root } = await cdp.send("DOM.getDocument");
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
  await Promise.all(
    nodeIds.map((nodeId) =>
      cdp.send("CSS.forcePseudoState", {
        nodeId,
        forcedPseudoClasses:
          pseudo === "active" && nodeId === targetId
            ? ["hover", "active"]
            : ["hover"],
      }),
    ),
  );
};

export interface PageCase {
  readonly id: string;
  readonly isModal: boolean;
  readonly viewport: number | null;
  readonly folders?: readonly string[];
}

export const openCase = Effect.fn("ParityPage.openCase")(function* (
  { page, cdp, base, errors }: Tab,
  side: Side,
  icons: Icons,
  { id, isModal, viewport, folders }: PageCase,
  theme: Theme = "dark",
) {
  const notReached = (step: Step) => (cause: unknown) =>
    new StateNotReachedError({ id, side, icons, step, cause });
  const reach = <A>(step: Step, run: () => Promise<A>) =>
    Effect.tryPromise({ try: run, catch: notReached(step) });
  const snapshot = Effect.fnUntraced(function* () {
    const captured = yield* capture(page, cdp).pipe(
      Effect.mapError(notReached("capture")),
    );
    const picture = yield* reach("capture", () =>
      page.screenshot({ fullPage: !isModal }),
    );
    return { captured, picture, errors: errors.splice(0) };
  });

  if (theme === "light" && !folders?.includes("Chart")) {
    yield* reach("quiet", async () => {
      await page.evaluate(() => {
        document.documentElement.dataset.theme = "light";
        for (const transition of document.getAnimations()) {
          if (
            transition instanceof CSSTransition &&
            transition.transitionProperty.endsWith("color") &&
            transition.playState === "running" &&
            transition.timeline === document.timeline
          ) {
            transition.finish();
          }
        }
      });
      await quiet(page);
    });
    return yield* snapshot();
  }

  const box = page.locator(`[data-case="${id}"]`);

  const raw = yield* reach("load", async () => {
    await page.mouse.move(0, 0);
    await page.setViewportSize({
      width: viewport ?? VIEWPORT.width,
      height: VIEWPORT.height,
    });
    errors.length = 0;
    const url = new URL(`${source(side)}.html`, base);
    url.searchParams.set("theme", theme);
    url.searchParams.set("icons", icons);
    url.searchParams.set("cases", id);
    await page.goto(url.href);
    await page.waitForFunction(
      (only) =>
        (document.querySelector(`[data-case="${only}"]`)?.childNodes.length ??
          0) > 0,
      id,
    );
    if (isModal) await page.getByRole("dialog").first().waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    // Each side moves focus into a dialog its own way, and the kit keeps it
    // there, so a modal case hides the focus ring.
    if (isModal) {
      await page.addStyleTag({
        content: ":focus-visible { outline-style: none !important; }",
      });
    }
    // A page's handlers attach a frame after it draws, so no input before.
    await twoFrames(page);
    return box.evaluate((element: HTMLElement) => element.dataset.state);
  });
  const state: CaseState | PointerState | undefined =
    raw === undefined
      ? undefined
      : yield* decodeState(raw).pipe(Effect.mapError(notReached("load")));

  if (state !== undefined && "pointer" in state) {
    // A real pointer, so each side's pointer handlers run.
    const { x, y } = yield* reach("find target", async () => {
      const bounds = await box.boundingBox();
      if (bounds === null) throw new Error("no box to point at");
      const point = {
        x: bounds.x + state.pointer.x,
        y: bounds.y + state.pointer.y,
      };
      await page.mouse.move(point.x, point.y);
      return point;
    });
    if (state.opensPopover === true) {
      yield* reach("open popover", async () => {
        await popoverShows(page);
        await twoFrames(page);
        // The mouse steps a pixel away and back, as a hand does: Astryx's
        // chart places its tooltip from the size it has at the pointer event,
        // which can come before its content draws.
        await page.mouse.move(x + 1, y);
        await page.mouse.move(x, y);
      });
    }
  } else if (state !== undefined) {
    const { pseudo, opensPopover, key, rightClick, focusInside } = state;
    const target = control(box, state.target);
    yield* reach("find target", async () => {
      if (pseudo !== "focus-visible") {
        return forcePseudo(cdp, target, pseudo);
      }
      // A key press then `focus()` shows as `:focus-visible`.
      await page.keyboard.press("Shift");
      if (opensPopover === true) {
        // Centered, so neither side places the popover against an edge.
        await target.evaluate((element) => {
          element.scrollIntoView({ block: "center" });
        });
      }
      await target.focus();
      if (key !== undefined) await page.keyboard.press(key);
      if (rightClick === true) await target.click({ button: "right" });
    });
    if (opensPopover === true) {
      yield* reach("open popover", () => popoverShows(page));
    }
    if (focusInside !== undefined) {
      yield* reach("find target", async () => {
        await page.keyboard.press("Shift");
        await control(page, focusInside).focus();
      });
    }
  }

  yield* reach("quiet", async () => {
    if (
      state !== undefined &&
      !("pointer" in state) &&
      state.pseudo === "focus-visible"
    ) {
      await page.waitForTimeout(DELAY_MS);
    }
    await twoFrames(page);
    await quiet(page);
  });

  return yield* snapshot();
});
