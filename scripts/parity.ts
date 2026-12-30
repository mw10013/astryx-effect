#!/usr/bin/env vpx
/**
 * Draws every case of parity/cases.ts with real Astryx and with the port, and
 * compares what the two paint. A failure is a difference you can put in one
 * sentence: this thing is drawn on one side only, or both sides draw it but its
 * place, size, text, color, border, corner, shadow, ring or icon shape differs
 * by more than a set limit (`lib/parity-facts/limits.ts`). Where the check
 * can't read a thing, such as a photo or a chart on a canvas, a visible patch
 * of the two pictures that differs is the failure.
 *
 * Each case loads on its own page (`lib/parity-page.ts`), with two sets of
 * icons: the neutral theme's, and one marker glyph registered for every name,
 * so a port that draws a glyph some other way than through the registry
 * differs. It builds the pages once and serves the build. A case passes when
 * each difference is one its `expectedDiff` lists (`lib/parity-verdict.ts`).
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
 * Writes `.parity/summary.md`, `.parity/facts.json` (how many facts each case
 * compared) and, for a case that fails, its pictures under `.parity/<icons>/`.
 * It prints the cases that fail and exits 1 when any does.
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
import * as Cause from "effect/Cause";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Clock from "effect/Clock";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import { type Browser, chromium, type Page } from "playwright";

import { decodeCases } from "#parity/wire.ts";

import { reportFailure } from "./lib/cli.ts";
import { compare, keyOf } from "./lib/parity-facts/compare.ts";
import { explain, findPatches } from "./lib/parity-facts/patches.ts";
import { read } from "./lib/parity-facts/read.ts";
import {
  type Icons,
  openCase,
  openTab,
  playwright,
  type Side,
  type Tab,
} from "./lib/parity-page.ts";
import {
  branchScope,
  reach,
  Reach,
  Scope,
  selectOnly,
  UPSTREAM,
} from "./lib/parity-scope.ts";
import { parityBuild } from "./lib/parity-server.ts";
import {
  declarationFor,
  describeFailure,
  Failure,
  judge,
  Outcome,
} from "./lib/parity-verdict.ts";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".parity");
const SIDES = ["astryx", "effect"] as const;
const ICONS = ["neutral", "marker"] as const;

/**
 * About what one worker's two pages take, and what the browser and the rest
 * of the machine keep, measured on a full run: 6.5 GB at 12 workers, 3.9 GB
 * at 6, 3.0 GB at 4.
 */
const WORKER_MB = 450;
const RESERVED_MB = 2048;

/**
 * Half the CPUs, since each worker draws two pages at once. On Linux, one per
 * CPU as far as the free memory holds: only Linux reports the memory a run
 * can take as free (`MemAvailable`); macOS reports free pages alone, far less.
 */
const defaultWorkers = () => {
  const cpus = os.availableParallelism();
  if (process.platform !== "linux") return Math.max(1, Math.floor(cpus / 2));
  const fits = Math.floor((os.freemem() / 2 ** 20 - RESERVED_MB) / WORKER_MB);
  return Math.max(1, Math.min(cpus, fits));
};

/**
 * How long the first page may take to list the cases: the Vite server
 * transforms every case's modules, which passes 30 s on a busy machine.
 */
const PAGE_LOAD_MS = 120_000;

/**
 * Every case's id, its expected differences, which ones are modal, and the
 * viewport width each names.
 */
const listCases = async (page: Page, base: URL) => {
  await page.goto(new URL("astryx.html?cases=", base).href);
  await page.waitForFunction(
    () => document.documentElement.dataset.cases,
    undefined,
    { timeout: PAGE_LOAD_MS },
  );
  return page.evaluate(() => document.documentElement.dataset.cases);
};

type Listed = Effect.Success<ReturnType<typeof decodeCases>>[number];

/** One case with one icon set. */
interface Job {
  readonly item: Listed;
  readonly icons: Icons;
}

interface Drawn {
  readonly outcome: Outcome;
  readonly pictures: Partial<Record<Side, Buffer>>;
}

type Tabs = Readonly<Record<Side, Tab>>;

/**
 * Draws both sides of a case at once and compares what they paint, leaving in
 * `pictures` the two it took.
 */
const compareCase = Effect.fnUntraced(function* (
  tabs: Tabs,
  { item, icons }: Job,
  pictures: Partial<Record<Side, Buffer>>,
) {
  const drawn = yield* Effect.all(
    {
      astryx: openCase(tabs.astryx, "astryx", icons, item),
      effect: openCase(tabs.effect, "effect", icons, item),
    },
    { concurrency: 2 },
  );
  pictures.astryx = drawn.astryx.picture;
  pictures.effect = drawn.effect.picture;
  const options = { viewportOnly: item.isModal };
  const painted = {
    astryx: read(drawn.astryx.captured, options),
    effect: read(drawn.effect.captured, options),
  };
  const { compared, differences } = compare(painted.astryx, painted.effect);
  const patches = yield* findPatches(
    drawn.astryx.picture,
    drawn.effect.picture,
  );
  return Outcome.Compared({
    compared,
    drawn: {
      astryx: painted.astryx.facts.length,
      effect: painted.effect.facts.length,
    },
    ...explain({
      astryx: painted.astryx,
      port: painted.effect,
      differences,
      patches,
    }),
    pageErrors: SIDES.flatMap((side) =>
      drawn[side].errors.map((message) => ({ side, message })),
    ),
    unread: SIDES.flatMap((side) =>
      painted[side].unread.map((what) => ({ side, what })),
    ),
  });
});

/** One case's outcome with one icon set: whatever goes wrong is its alone. */
const drawCase = Effect.fn("Parity.drawCase")(function* (tabs: Tabs, job: Job) {
  const pictures: Partial<Record<Side, Buffer>> = {};
  const outcome = yield* compareCase(tabs, job, pictures).pipe(
    Effect.catchTag("StateNotReachedError", ({ side, step, cause }) =>
      Effect.succeed(Outcome.NotReached({ side, step, cause })),
    ),
    Effect.catchCause((cause) =>
      Cause.hasInterrupts(cause)
        ? Effect.failCause(cause)
        : Effect.succeed(Outcome.CheckBroke({ cause: Cause.squash(cause) })),
    ),
  );
  return { outcome, pictures } satisfies Drawn;
});

/**
 * One worker: two tabs, each in a context of its own, taking cases until none
 * are left. After a case it couldn't compare, it takes new tabs, since the old
 * ones may be stuck. The case is not tried again: a second try would hide a
 * page that isn't ready.
 */
const work = Effect.fn("Parity.work")(function* (
  browser: Browser,
  base: URL,
  queue: Job[],
  finish: (job: Job, drawn: Drawn) => Effect.Effect<void>,
) {
  while (queue.length > 0) {
    yield* Effect.gen(function* () {
      const tabs = {
        astryx: yield* openTab(browser, base),
        effect: yield* openTab(browser, base),
      };
      for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
        const drawn = yield* drawCase(tabs, job);
        yield* finish(job, drawn);
        if (drawn.outcome._tag !== "Compared") return;
      }
    }).pipe(Effect.scoped);
  }
});

/** The keys a declaration of the case would list, each as often as it needs. */
const keysOf = (outcomes: readonly Outcome[]) => {
  const counts = new Map<string, number>();
  for (const outcome of outcomes) {
    if (outcome._tag !== "Compared") continue;
    for (const [key, { length }] of Map.groupBy(outcome.differences, keyOf)) {
      counts.set(key, Math.max(counts.get(key) ?? 0, length));
    }
  }
  return [...counts].flatMap(([key, count]) =>
    Array.from({ length: count }, () => key),
  );
};

const comparedBy = (outcome: Outcome) =>
  outcome._tag === "Compared" ? outcome.compared : null;

const stackOf = (cause: unknown) =>
  cause instanceof Error ? (cause.stack ?? cause.message) : String(cause);

interface Report {
  readonly id: string;
  readonly compared: Readonly<Record<Icons, number | null>>;
  /** The case's block in the output, when it fails. */
  readonly failure: readonly string[] | undefined;
  /** What `summary.md` adds to a failing block. */
  readonly detail: readonly string[];
  /** The case's reason, when its declaration covers a difference it shows. */
  readonly declared: string | undefined;
}

/** Judges one case and, when it fails, writes its pictures. */
const report = Effect.fn("Parity.report")(function* (
  item: Listed,
  drawn: Readonly<Record<Icons, Drawn>>,
) {
  const fs = yield* FileSystem.FileSystem;
  const failures = judge({
    item,
    platform: process.platform,
    neutral: drawn.neutral.outcome,
    marker: drawn.marker.outcome,
  });
  const declaration = declarationFor(item, process.platform);
  const outcomes = ICONS.map((icons) => drawn[icons].outcome);
  const covers = keysOf(outcomes).some(
    (key) => declaration?.differences.includes(key) === true,
  );
  const result = {
    id: item.id,
    compared: {
      neutral: comparedBy(drawn.neutral.outcome),
      marker: comparedBy(drawn.marker.outcome),
    },
    declared: covers ? declaration?.reason : undefined,
  };
  if (failures.length === 0) {
    return { ...result, failure: undefined, detail: [] } satisfies Report;
  }

  const shown: string[] = [];
  for (const icons of ICONS) {
    for (const side of SIDES) {
      const picture = drawn[icons].pictures[side];
      if (picture === undefined) continue;
      const directory = path.join(OUT, icons);
      const file = path.join(directory, `${item.id}.${side}.png`);
      yield* fs.makeDirectory(directory, { recursive: true });
      yield* fs.writeFile(file, picture);
      shown.push(path.relative(ROOT, file));
    }
  }
  const { marker } = drawn;
  const isMarkerOnly = (failure: Failure) =>
    failure._tag === "Undeclared" &&
    marker.outcome._tag === "Compared" &&
    marker.outcome.differences.includes(failure.difference);
  const causes = failures.flatMap((failure) =>
    failure._tag === "NotReached" || failure._tag === "CheckBroke"
      ? [`  cause: ${stackOf(failure.cause).replaceAll("\n", "\n    ")}`]
      : [],
  );
  // With one icon set not compared, the list may lack a key.
  const keys =
    failures.some(Failure.$is("Undeclared")) &&
    outcomes.every(Outcome.$is("Compared"))
      ? [
          "  keys:",
          ...keysOf(outcomes).map((key) => `    ${JSON.stringify(key)},`),
        ]
      : [];
  return {
    ...result,
    failure: [
      `${item.id}: FAIL`,
      ...failures.map(
        (failure) =>
          `  ${describeFailure(failure)}${isMarkerOnly(failure) ? " (marker icons)" : ""}`,
      ),
      ...(shown.length > 0
        ? [`  pictures: ${shown.slice(0, 2).join(" ")}`]
        : []),
    ],
    detail: [...causes, ...keys],
  } satisfies Report;
}, Effect.orDie);

const ALL_HINT = `Run \`vp run parity --all\` to draw every case, as for a dependency upgrade or a release.`;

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
  const started = yield* Clock.currentTimeMillis;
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

  const queue = cases.flatMap((item) =>
    ICONS.map((icons): Job => ({ item, icons })),
  );
  const used = Math.max(1, Math.min(workers, queue.length));
  const reports: Report[] = [];
  /** The cases with one icon set drawn and the other still to come. */
  const half = new Map<string, Partial<Record<Icons, Drawn>>>();
  const context = yield* Effect.context<FileSystem.FileSystem>();
  const finish = Effect.fnUntraced(function* (job: Job, drawn: Drawn) {
    const { id } = job.item;
    const both = { ...half.get(id), [job.icons]: drawn };
    const { neutral, marker } = both;
    if (neutral === undefined || marker === undefined) {
      half.set(id, both);
      return;
    }
    half.delete(id);
    reports.push(
      yield* report(job.item, { neutral, marker }).pipe(
        Effect.provideContext(context),
      ),
    );
  });
  yield* Effect.all(
    Array.from({ length: used }, () => work(browser, base, queue, finish)),
    { concurrency: "unbounded" },
  );

  const sorted = reports.toSorted((a, b) => a.id.localeCompare(b.id));
  const failed = sorted.filter((item) => item.failure !== undefined);
  const declared = sorted.filter((item) => item.declared !== undefined);
  const compared = sorted.reduce(
    (sum, { compared }) =>
      sum + (compared.neutral ?? 0) + (compared.marker ?? 0),
    0,
  );
  const seconds = Math.round(
    ((yield* Clock.currentTimeMillis) - started) / 1000,
  );
  const headline = `${String(cases.length)} cases, each with both icon sets, ${compared.toLocaleString("en-US")} facts compared, ${String(seconds)} s on ${String(used)} workers: ${String(failed.length)} FAIL, ${String(declared.length)} with declared differences`;
  const blocks = (lines: (item: Report) => readonly string[]) =>
    failed.flatMap((item) => ["", ...(item.failure ?? []), ...lines(item)]);

  yield* fs.writeFileString(
    path.join(OUT, "facts.json"),
    `${JSON.stringify(Object.fromEntries(sorted.map((item) => [item.id, item.compared])), null, 1)}\n`,
  );
  yield* fs.writeFileString(
    path.join(OUT, "summary.md"),
    `${[
      ...scopeLines,
      "",
      headline,
      ...blocks(({ detail }) => detail),
      ...(declared.length > 0 ? ["", "Declared differences:", ""] : []),
      ...declared.map((item) => `${item.id}: ${item.declared ?? ""}`),
    ].join("\n")}\n`,
  );
  yield* Console.log([headline, ...blocks(() => [])].join("\n"));
  if (failed.length > 0) process.exitCode = 1;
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
        "How many cases are drawn at once. Defaults to half the CPUs, on Linux to one per CPU as far as the free memory holds",
      ),
      Flag.withDefault(defaultWorkers()),
    ),
  },
  ({ only, all, workers }) => run(only, all, workers),
).pipe(
  Command.withDescription(
    "Draw the parity cases the branch's changes reach, or every case, with Astryx and with the port, and compare what they paint",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    [
      "SchemaError",
      "GitError",
      "NoCaseMatchesError",
      "ParityServerError",
      "PlaywrightError",
      "PlatformError",
    ],
    reportFailure,
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
