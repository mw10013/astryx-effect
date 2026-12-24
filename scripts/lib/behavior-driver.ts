import os from "node:os";
import path from "node:path";

import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import {
  type Browser,
  chromium,
  type ConsoleMessage,
  type Page,
} from "playwright";
import { build, preview } from "vite";

import type { Probe, Spot } from "#behavior/page.ts";
import {
  describeJourney,
  type Direction,
  type Journey,
  type Part,
  type Side,
  type Snapshot,
  type Step,
  type Subject,
  type Trace,
} from "#behavior/trace.ts";

export class BehaviorError extends Schema.TaggedError<BehaviorError>()(
  "BehaviorError",
  { step: Schema.String, cause: Schema.Defect() },
) {
  override get message() {
    return `behavior ${this.step}: ${String(this.cause)}`;
  }
}

const attempt = <A>(step: string, run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new BehaviorError({ step, cause }),
  });

const PAGES = path.join(import.meta.dirname, "../../behavior");
const CONFIG = path.join(PAGES, "vite.config.ts");

const behaviorPages = (outDir: string) =>
  Effect.acquireRelease(
    attempt("build", async () => {
      await build({
        configFile: CONFIG,
        logLevel: "error",
        build: {
          outDir,
          emptyOutDir: true,
          minify: false,
          target: "esnext",
          reportCompressedSize: false,
          rolldownOptions: {
            input: ["astryx", "effect"].map((side) =>
              path.join(PAGES, `${side}.html`),
            ),
          },
        },
      });
      return preview({
        configFile: CONFIG,
        logLevel: "error",
        build: { outDir },
        preview: {
          port: 0,
          host: "127.0.0.1",
          headers: { "Cache-Control": "max-age=3600" },
        },
      });
    }),
    (server) => Effect.promise(() => server.close()),
  ).pipe(
    Effect.flatMap((server) => {
      const base = server.resolvedUrls?.local[0];
      return base === undefined
        ? new BehaviorError({ step: "serve", cause: "it has no URL" })
        : Effect.succeed(base);
    }),
  );

const behaviorBrowser = Effect.acquireRelease(
  attempt("launch", () =>
    chromium.launch({
      args: ["--enable-blink-features=ComputedAccessibilityInfo"],
    }),
  ),
  (browser) => Effect.promise(() => browser.close()),
);

const DESKTOP = { width: 1000, height: 700 };
const PHONE = { width: 390, height: 700 };

/** Whether the page needs a clock the driver can skip ahead, so a delay passes at once. */
const hasDelay = ({ hover, notice }: Subject) =>
  hover !== undefined || notice !== undefined;

const behaviorPage = (browser: Browser, hasFakeClock: boolean) =>
  Effect.acquireRelease(
    attempt("context", () =>
      browser.newContext({
        viewport: DESKTOP,
        reducedMotion: "reduce",
      }),
    ),
    (context) => Effect.promise(() => context.close()),
  ).pipe(
    Effect.flatMap((context) =>
      attempt("page", async () => {
        if (hasFakeClock) await context.clock.install();
        const page = await context.newPage();
        // Playwright takes over the file picker a moment after the first
        // listener, too late for one that a key opens at once.
        page.on("filechooser", () => undefined);
        return page;
      }),
    ),
  );

declare const behavior: Probe;

const PRESS_FRAMES = 2;
const MAX_TABS = 8;
/** Longer than any hover delay, and shorter than a notice stays. */
const REST_MILLIS = 1000;
const MAX_USES = 20;
const PULL_MOVES = 8;
const PICKER_MILLIS = 2000;

type At = Exclude<Spot, string>;

const middleOf = (page: Page, part: Part) =>
  page.evaluate((wanted) => behavior.middleOf(wanted), part);

const frames = (page: Page, count: number) =>
  page.evaluate((wanted) => behavior.frames(wanted), count);

const pressMouse = async (
  page: Page,
  { x, y }: At,
  button: "left" | "right" = "left",
) => {
  await page.mouse.move(x, y);
  await page.mouse.down({ button });
  await frames(page, PRESS_FRAMES);
  await page.mouse.up({ button });
};

const edgeFrom = (
  { x, y }: At,
  to: Direction,
  { width, height }: typeof DESKTOP,
) =>
  ({
    left: { x: 1, y },
    right: { x: width - 1, y },
    up: { x, y: 1 },
    down: { x, y: height - 1 },
  })[to];

const pressKey = async (page: Page, name: string) => {
  const [last = name, ...held] = name.split("+").toReversed();
  for (const modifier of held) await page.keyboard.down(modifier);
  await page.keyboard.down(last);
  await frames(page, PRESS_FRAMES);
  await page.keyboard.up(last);
  for (const modifier of held) await page.keyboard.up(modifier);
};

const act = async (
  page: Page,
  step: Step,
  subject: Subject,
): Promise<Snapshot["missed"]> => {
  switch (step.do) {
    case "press":
    case "right-press": {
      const at = await middleOf(page, step.part);
      if (typeof at === "string") return at;
      await pressMouse(page, at, step.do === "press" ? "left" : "right");
      return undefined;
    }
    case "hover":
    case "leave": {
      const at = await middleOf(
        page,
        step.do === "hover" ? step.part : "blank",
      );
      if (typeof at === "string") return at;
      await page.mouse.move(at.x, at.y, { steps: PULL_MOVES });
      return undefined;
    }
    case "pull": {
      const at = await middleOf(page, step.part);
      if (typeof at === "string") return at;
      const end = edgeFrom(at, step.to, page.viewportSize() ?? DESKTOP);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      for (let move = 1; move <= PULL_MOVES; move += 1) {
        const done = move / PULL_MOVES;
        await page.mouse.move(
          at.x + (end.x - at.x) * done,
          at.y + (end.y - at.y) * done,
        );
        await frames(page, 1);
      }
      await page.mouse.up();
      return undefined;
    }
    case "choose": {
      if (step.by === "press") {
        const at = await middleOf(page, "field");
        if (typeof at === "string") return at;
      } else {
        const missed = await act(
          page,
          { do: "tab-to", part: "field" },
          subject,
        );
        if (missed !== undefined) return missed;
      }
      const chooser = page
        .waitForEvent("filechooser", { timeout: PICKER_MILLIS })
        .catch(() => undefined);
      await (step.by === "press"
        ? act(page, { do: "press", part: "field" }, subject)
        : pressKey(page, step.by));
      await (
        await chooser
      )?.setFiles(
        step.files.map((name) => ({
          name,
          mimeType: name.endsWith(".png") ? "image/png" : "text/plain",
          buffer: Buffer.from(name),
        })),
      );
      return undefined;
    }
    case "wait": {
      await page.clock.runFor(step.seconds * 1000);
      return undefined;
    }
    case "use-up": {
      const { part, by } = step;
      if (by === "Enter") {
        const missed = await act(page, { do: "tab-to", part }, subject);
        if (missed !== undefined) return missed;
      }
      for (let uses = 0; uses < MAX_USES; uses += 1) {
        if (
          await page.evaluate((one) => behavior.isDisabledOrGone(one), part)
        ) {
          return uses === 0 ? "absent" : undefined;
        }
        if (by === "Enter") {
          await pressKey(page, "Enter");
        } else {
          const missed = await act(page, { do: "press", part }, subject);
          if (missed !== undefined) return missed;
        }
        await page.evaluate(() => behavior.settle());
      }
      return "absent";
    }
    case "tab-to": {
      const isThere = () =>
        page.evaluate((part) => behavior.focusIsOn(part), step.part);
      if (step.part === "field") {
        const at = await middleOf(page, "before");
        if (typeof at === "string") return at;
        await pressMouse(page, at);
        // Tab may scroll the field under a mouse left in the dialog.
        const away = await middleOf(page, "blank");
        if (typeof away !== "string") await page.mouse.move(away.x, away.y);
      } else if (await page.evaluate(() => behavior.isPopupOpen())) {
        if (await isThere()) return undefined;
      } else {
        await act(page, { do: "tab-to", part: "field" }, subject);
        if (await isThere()) return undefined;
      }
      for (let tabs = 0; tabs < MAX_TABS; tabs += 1) {
        // A card that focus opens is in the Tab order once its delay is over.
        if (subject.hover !== undefined) await page.clock.runFor(REST_MILLIS);
        await pressKey(page, "Tab");
        await page.evaluate(() => behavior.settle());
        if (await isThere()) return undefined;
      }
      return "absent";
    }
    case "key": {
      await pressKey(page, step.key);
      return undefined;
    }
    case "type": {
      for (const letter of step.text) {
        await page.keyboard.press(letter === " " ? "Space" : letter);
        await frames(page, 1);
      }
      return undefined;
    }
    case "decorate":
    case "lock": {
      const isDone = await page.evaluate(
        (change) => behavior.appChanges(change),
        step.do === "lock" ? step.to : step.decoration,
      );
      return isDone ? undefined : "absent";
    }
    case "drag": {
      const at = await middleOf(page, "layer");
      if (typeof at === "string") return at;
      await page.mouse.move(at.x - at.width / 2 + 4, at.y);
      await page.mouse.down();
      for (let part = 1; part <= 6; part += 1) {
        await page.mouse.move(at.x - at.width / 2 + 4 + part * 30, at.y);
        await frames(page, 1);
      }
      await page.mouse.up();
      return undefined;
    }
  }
};

const runJourney = async (
  page: Page,
  base: string,
  side: Side,
  subject: Subject,
  journey: Journey,
): Promise<readonly Snapshot[]> => {
  const errors: string[] = [];
  let lastLog = "nothing";
  const onError = (error: Error) => {
    errors.push(error.message);
  };
  const onConsole = (message: ConsoleMessage) => {
    lastLog = message.text();
    if (message.type() === "error") errors.push(lastLog);
  };
  page.on("pageerror", onError);
  page.on("console", onConsole);
  try {
    await page.setViewportSize(
      subject.phoneVariants?.includes(journey.variant) === true
        ? PHONE
        : DESKTOP,
    );
    const query = new URLSearchParams({
      subject: subject.name,
      variant: journey.variant,
      place: journey.place,
      state: journey.state,
    });
    await page.goto(`${base}${side}.html?${query.toString()}`);
    await page
      .waitForFunction(
        () => document.querySelector("#mounted")?.childElementCount !== 0,
      )
      .catch((cause: unknown) => {
        throw new Error(
          `the page drew nothing, and logged ${errors[0] ?? lastLog}`,
          { cause },
        );
      });
    const look = async (missed?: Snapshot["missed"]): Promise<Snapshot> => {
      const { isSettled, seen } = await page.evaluate(async () => {
        const settled = await behavior.settle();
        return { isSettled: settled, seen: behavior.snapshot() };
      });
      return {
        ...seen,
        errors: [...errors],
        ...(missed && { missed }),
        unsettled: !isSettled,
      };
    };
    const snapshots = [await look()];
    for (const step of journey.steps) {
      const missed = await act(page, step, subject);
      if (subject.hover !== undefined) await page.clock.runFor(REST_MILLIS);
      snapshots.push(await look(missed));
    }
    return snapshots;
  } finally {
    page.off("pageerror", onError);
    page.off("console", onConsole);
  }
};

export interface Job {
  readonly side: Side;
  readonly subject: Subject;
  readonly journey: Journey;
}

export const idOf = ({ side, subject, journey }: Job) =>
  `${side} ${describeJourney(subject, journey)}`;

export interface Ran {
  readonly traces: readonly Trace[];
  readonly millis: number;
}

export const checkRan = Effect.fn("BehaviorDriver.checkRan")(function* (
  jobs: readonly Job[],
  traces: readonly Trace[],
) {
  if (jobs.length === 0) {
    return yield* new BehaviorError({
      step: "run",
      cause: "it has no journeys to run",
    });
  }
  const ran = new Set(traces.map(idOf));
  const left = jobs.map(idOf).filter((id) => !ran.has(id));
  const [first] = left;
  if (first !== undefined) {
    return yield* new BehaviorError({
      step: "run",
      cause: `it ran ${String(jobs.length - left.length)} of ${String(jobs.length)} journeys. The first left out: ${first}`,
    });
  }
  const short = traces.find(
    ({ journey, snapshots }) => snapshots.length !== journey.steps.length + 1,
  );
  if (short !== undefined) {
    return yield* new BehaviorError({
      step: "run",
      cause: `it stopped before the last step of ${idOf(short)}`,
    });
  }
});

/**
 * A journey mostly waits for frames, which come 60 a second however idle the
 * machine is, so a CPU has room for two pages.
 */
export const DEFAULT_WORKERS = 2 * os.availableParallelism();

export const runJobs = Effect.fn("BehaviorDriver.runJobs")(function* (
  jobs: readonly Job[],
  outDir: string,
  workers: number,
) {
  const base = yield* behaviorPages(outDir);
  const browser = yield* behaviorBrowser;
  const queue = yield* Queue.unbounded<Job>();
  yield* Queue.offerAll(queue, jobs);
  const started = yield* Clock.currentTimeMillis;
  const done = new Map<Job, Trace>();
  yield* Effect.forEach(
    Array.from({ length: Math.min(workers, jobs.length) }),
    () =>
      Effect.gen(function* () {
        const pages = new Map<boolean, Page>();
        while (true) {
          const next = yield* Queue.poll(queue);
          if (Option.isNone(next)) return;
          const { side, subject, journey } = next.value;
          const hasFakeClock = hasDelay(subject);
          const page =
            pages.get(hasFakeClock) ??
            (yield* behaviorPage(browser, hasFakeClock));
          pages.set(hasFakeClock, page);
          const snapshots = yield* attempt(idOf(next.value), () =>
            runJourney(page, base, side, subject, journey),
          );
          done.set(next.value, { side, subject, journey, snapshots });
        }
      }).pipe(Effect.scoped),
    { concurrency: "unbounded", discard: true },
  );
  const traces = jobs.flatMap((job) => done.get(job) ?? []);
  yield* checkRan(jobs, traces);
  const ran: Ran = {
    traces,
    millis: (yield* Clock.currentTimeMillis) - started,
  };
  return ran;
}, Effect.scoped);
