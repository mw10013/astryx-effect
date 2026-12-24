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

import type { Probe } from "#behavior/page.ts";
import {
  describeJourney,
  type Journey,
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
        preview: { port: 0, host: "127.0.0.1" },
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

const behaviorPage = (browser: Browser) =>
  Effect.acquireRelease(
    attempt("context", () =>
      browser.newContext({
        viewport: { width: 1000, height: 700 },
        reducedMotion: "reduce",
      }),
    ),
    (context) => Effect.promise(() => context.close()),
  ).pipe(Effect.flatMap((context) => attempt("page", () => context.newPage())));

declare const behavior: Probe;

const PRESS_FRAMES = 2;
const MAX_TABS = 8;

const frames = (page: Page, count: number) =>
  page.evaluate((wanted) => behavior.frames(wanted), count);

const pressMouse = async (page: Page, x: number, y: number) => {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await frames(page, PRESS_FRAMES);
  await page.mouse.up();
};

const pressKey = async (page: Page, name: string) => {
  const [last = name, ...held] = name.split("+").toReversed();
  for (const modifier of held) await page.keyboard.down(modifier);
  await page.keyboard.down(last);
  await frames(page, PRESS_FRAMES);
  await page.keyboard.up(last);
  for (const modifier of held) await page.keyboard.up(modifier);
};

const act = async (page: Page, step: Step): Promise<Snapshot["missed"]> => {
  switch (step.do) {
    case "press": {
      const at = await page.evaluate(
        (part) => behavior.middleOf(part),
        step.part,
      );
      if (typeof at === "string") return at;
      await pressMouse(page, at.x, at.y);
      return undefined;
    }
    case "tab-to": {
      const isThere = () =>
        page.evaluate((part) => behavior.focusIsOn(part), step.part);
      if (step.part === "field") {
        const at = await page.evaluate(() => behavior.middleOf("before"));
        if (typeof at === "string") return at;
        await pressMouse(page, at.x, at.y);
      } else {
        await act(page, { do: "tab-to", part: "field" });
      }
      for (let tabs = 0; tabs < MAX_TABS; tabs += 1) {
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
    case "decorate": {
      const isDone = await page.evaluate(
        (decoration) => behavior.decorate(decoration),
        step.decoration,
      );
      return isDone ? undefined : "absent";
    }
    case "drag": {
      const at = await page.evaluate(() => behavior.middleOf("dialog-text"));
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
      snapshots.push(await look(await act(page, step)));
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
        const page = yield* behaviorPage(browser);
        while (true) {
          const next = yield* Queue.poll(queue);
          if (Option.isNone(next)) return;
          const { side, subject, journey } = next.value;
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
