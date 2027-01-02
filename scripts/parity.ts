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
 * differs. It builds the pages once, when it has a case to draw. A case passes
 * when each difference is one its `expectedDiff` lists (`lib/parity-verdict.ts`).
 *
 * By default it draws only the cases the branch's changes can reach: the
 * files it changes against its merge base with origin/main, committed or
 * not. The build's module graph traces each changed file under `src/` and
 * `parity/components/` to the component folders that import it, and a case
 * runs when its own folder, or the folder of any node kind it draws, is one
 * of them. A change the graph can't trace, such as the harness,
 * `parity/shared`, a top-level parity file, a config or the lockfile, draws
 * every case; one no parity page reads, such as the site or a test, draws
 * none. `--all` takes every case, for a dependency upgrade or a release.
 *
 * Either way it leaves out a case that passed before with the same files, in
 * any worktree (`lib/passes.ts`). `--fresh` draws those too. `--only` always
 * draws, and stores nothing.
 *
 * Writes `.parity/summary.md`, `.parity/facts.json` (how many facts each case
 * compared) and, for a case that fails, its pictures under `.parity/<icons>/`.
 * It prints the cases that fail and exits 1 when any does.
 *
 *   vp run parity
 *   vp run parity --all
 *   vp run parity --all --fresh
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
import * as Clock from "effect/Clock";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { chromium, type Page } from "playwright";

import { decodeCases } from "#parity/wire.ts";

import { reportFailure } from "./lib/cli.ts";
import {
  type Drawn,
  type Job,
  type Listed,
  OUT,
  report,
  type Report,
  work,
} from "./lib/parity-case.ts";
import { type Icons, playwright, type Theme } from "./lib/parity-page.ts";
import { filesOf, harnessFiles, readPages } from "./lib/parity-pages.ts";
import {
  branchScope,
  reach,
  Reach,
  Scope,
  selectOnly,
  UPSTREAM,
} from "./lib/parity-scope.ts";
import { parityBuild } from "./lib/parity-server.ts";
import { openPasses, type Pass } from "./lib/passes.ts";

/**
 * About what one worker's two pages take, and what the browser and the rest
 * of the machine keep, measured on a full run: 6.5 GB at 12 workers, 3.9 GB
 * at 6, 3.0 GB at 4.
 */
const WORKER_MB = 450;
const RESERVED_MB = 2048;

/**
 * On Linux, one worker per CPU as far as the free memory holds: only Linux
 * reports the memory a run can take as free (`MemAvailable`); macOS reports
 * free pages alone, far less.
 */
const defaultWorkers = () => {
  const cpus = os.availableParallelism();
  if (process.platform !== "linux") return Math.max(1, Math.floor(cpus / 2));
  const fits = Math.floor((os.freemem() / 2 ** 20 - RESERVED_MB) / WORKER_MB);
  return Math.max(1, Math.min(cpus, fits));
};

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

const CasePass = Schema.Array(
  Schema.Struct({
    id: Schema.String,
    compared: Schema.Struct({
      neutral: Schema.NullOr(Schema.Number),
      marker: Schema.NullOr(Schema.Number),
    }),
    declared: Schema.optional(Schema.String),
  }),
);
type CasePass = typeof CasePass.Type;

/** PARITY_SELF=1 draws Astryx on both sides, which says nothing of the port. */
const isSelf = process.env.PARITY_SELF === "1";

const run = Effect.fn("Parity.run")(function* (
  only: Option.Option<string>,
  all: boolean,
  fresh: boolean,
  workers: number,
) {
  const started = yield* Clock.currentTimeMillis;
  const fs = yield* FileSystem.FileSystem;
  yield* fs.remove(OUT, { recursive: true, force: true });
  yield* fs.makeDirectory(OUT, { recursive: true });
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
  const opened = yield* Effect.cached(
    Effect.gen(function* () {
      const build = yield* parityBuild(path.join(OUT, "pages"));
      const browser = yield* Effect.acquireRelease(
        playwright("launch", () => chromium.launch()),
        (launched) => Effect.promise(() => launched.close()),
      );
      return { browser, base: new URL(build.base), graph: build.graph };
    }),
  );
  const harness = yield* harnessFiles;
  const { listed, graph } = yield* readPages(
    started,
    harness,
    Effect.gen(function* () {
      const { browser, base, graph } = yield* opened;
      const listed = yield* Effect.acquireUseRelease(
        playwright("page", () => browser.newPage()),
        (page) =>
          playwright("list", () => listCases(page, base)).pipe(
            Effect.flatMap(decodeCases),
          ),
        (page) => Effect.promise(() => page.close()),
      );
      return { listed, graph };
    }),
  );
  const reached =
    scope._tag === "Changed"
      ? reach(graph, scope.traced)
      : Reach.Everything({ reason: scope.reason });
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
        : [`Taking every case: ${reason}.`],
    Folders: ({ folders }) => [
      ...describeReach(folders, cases, listed.length),
      ALL_HINT,
    ],
  });
  yield* Console.log(scopeLines.join("\n"));
  if (cases.length === 0) return;

  const filesFor = filesOf(graph, harness);
  const passes = yield* openPasses("parity", CasePass);
  // A case asked for by name always draws, and like a self check says nothing
  // about later runs.
  const isApart = isSelf || Option.isSome(only);
  const known = yield* Effect.forEach(cases, (item) =>
    fresh || isApart ? Effect.succeedNone : passes.find(item.id),
  );
  const kept = known.flatMap(Option.toArray);
  const stale = cases.filter((_, index) =>
    Option.isNone(known[index] ?? Option.none()),
  );
  if (kept.length > 0)
    yield* Console.log(
      `${String(kept.length)} of ${String(cases.length)} cases passed before with the same files, so ${String(stale.length)} are drawn. \`--fresh\` draws every one.`,
    );

  const queue = stale.map((item): Job => ({ item, icons: "neutral" }));
  const used = Math.min(workers, queue.length);
  const reports: Report[] = kept.flatMap(({ value }) =>
    value.map(({ id, compared, declared }) => ({
      id,
      compared,
      declared,
      failure: undefined,
      detail: [],
    })),
  );
  const reported: Report[] = [];
  const half = new Map<string, Partial<Record<Icons, Drawn>>>();
  const context = yield* Effect.context<FileSystem.FileSystem>();
  const finish = Effect.fnUntraced(function* (
    job: Job,
    theme: Theme,
    drawn: Drawn,
  ) {
    const id = theme === "dark" ? job.item.id : `${job.item.id}.light`;
    const both = { ...half.get(id), [job.icons]: drawn };
    const { neutral, marker } = both;
    if (neutral === undefined || marker === undefined) {
      half.set(id, both);
      return;
    }
    half.delete(id);
    const { expectedDiff } = job.item;
    const declaration =
      theme === "light" && expectedDiff?.lightDifferences !== undefined
        ? { ...expectedDiff, differences: expectedDiff.lightDifferences }
        : expectedDiff;
    reported.push(
      yield* report(
        { ...job.item, id, expectedDiff: declaration },
        { neutral, marker },
      ).pipe(Effect.provideContext(context)),
    );
  });
  const savePasses = Effect.suspend(() => {
    const byId = new Map(reported.map((item) => [item.id, item]));
    const added = new Map<string, Pass<CasePass>>();
    for (const item of isApart ? [] : stale) {
      const themes = [item.id, `${item.id}.light`].flatMap(
        (id) => byId.get(id) ?? [],
      );
      if (themes.length < 2 || themes.some(({ failure }) => failure)) continue;
      added.set(item.id, {
        files: filesFor(item),
        value: themes.map(({ id, compared, declared }) => ({
          id,
          compared,
          ...(declared === undefined ? {} : { declared }),
        })),
      });
    }
    return passes.save(started, added);
  });
  if (queue.length > 0) {
    const { browser, base } = yield* opened;
    // A run that is stopped keeps what had passed by then.
    yield* Effect.all(
      Array.from({ length: used }, () => work(browser, base, queue, finish)),
      { concurrency: "unbounded" },
    ).pipe(Effect.onInterrupt(() => Effect.ignore(savePasses)));
    yield* savePasses;
  }
  reports.push(...reported);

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
  const headline = `${String(cases.length)} cases, ${String(reports.length)} theme results with both icon sets, ${compared.toLocaleString("en-US")} facts compared, ${String(stale.length)} cases drawn in ${String(seconds)} s on ${String(used)} workers: ${String(failed.length)} FAIL, ${String(declared.length)} with declared differences`;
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
        "Take every case, not only those the branch's changes reach: for a dependency upgrade or a release",
      ),
      Flag.withDefault(false),
    ),
    fresh: Flag.Boolean("fresh").pipe(
      Flag.withDescription(
        "Draw the cases that passed before with the same files too",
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
  ({ only, all, fresh, workers }) => run(only, all, fresh, workers),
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
