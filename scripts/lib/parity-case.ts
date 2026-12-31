import path from "node:path";

import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import type { Browser } from "playwright";

import type { decodeCases } from "#parity/wire.ts";

import { compare, keyOf } from "./parity-facts/compare.ts";
import { explain, findPatches, matcherOf } from "./parity-facts/patches.ts";
import { read } from "./parity-facts/read.ts";
import {
  type Icons,
  openCase,
  openTab,
  type Side,
  type Tab,
  type Theme,
} from "./parity-page.ts";
import {
  declarationFor,
  describeFailure,
  Failure,
  judge,
  Outcome,
} from "./parity-verdict.ts";

const ROOT = path.join(import.meta.dirname, "../..");
export const OUT = path.join(ROOT, ".parity");
const SIDES = ["astryx", "effect"] as const;
export const ICONS = ["neutral", "marker"] as const;

export type Listed = Effect.Success<ReturnType<typeof decodeCases>>[number];

export interface Job {
  readonly item: Listed;
  readonly icons: Icons;
}

export interface Drawn {
  readonly outcome: Outcome;
  readonly pictures: Partial<Record<Side, Buffer>>;
}

type Tabs = Readonly<Record<Side, Tab>>;

const compareCase = Effect.fnUntraced(function* (
  tabs: Tabs,
  { item, icons }: Job,
  theme: Theme,
  pictures: Partial<Record<Side, Buffer>>,
) {
  const drawn = yield* Effect.all(
    {
      astryx: openCase(tabs.astryx, "astryx", icons, item, theme),
      effect: openCase(tabs.effect, "effect", icons, item, theme),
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
  const matches = yield* matcherOf(
    drawn.astryx.picture,
    drawn.effect.picture,
    differences,
    patches,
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
      matches,
    }),
    pageErrors: SIDES.flatMap((side) =>
      drawn[side].errors.map((message) => ({ side, message })),
    ),
    unread: SIDES.flatMap((side) =>
      painted[side].unread.map((what) => ({ side, what })),
    ),
  });
});

const drawCase = Effect.fn("Parity.drawCase")(function* (
  tabs: Tabs,
  job: Job,
  theme: Theme,
) {
  const pictures: Partial<Record<Side, Buffer>> = {};
  const outcome = yield* compareCase(tabs, job, theme, pictures).pipe(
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
 * One worker takes cases until none are left. After a case it couldn't compare
 * it takes new tabs, since the old ones may be stuck. The case isn't tried
 * again: a second try would hide a page that isn't ready.
 */
export const work = Effect.fn("Parity.work")(function* (
  browser: Browser,
  base: URL,
  queue: Job[],
  finish: (job: Job, theme: Theme, drawn: Drawn) => Effect.Effect<void>,
) {
  while (queue.length > 0) {
    yield* Effect.gen(function* () {
      const tabs = {
        astryx: yield* openTab(browser, base),
        effect: yield* openTab(browser, base),
      };
      for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
        for (const theme of ["dark", "light"] as const) {
          const drawn = yield* drawCase(tabs, job, theme);
          yield* finish(job, theme, drawn);
          if (drawn.outcome._tag !== "Compared") return;
        }
      }
    }).pipe(Effect.scoped);
  }
});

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

export interface Report {
  readonly id: string;
  readonly compared: Readonly<Record<Icons, number | null>>;
  readonly failure: readonly string[] | undefined;
  readonly detail: readonly string[];
  readonly declared: string | undefined;
}

export const report = Effect.fn("Parity.report")(function* (
  item: Listed,
  drawn: Readonly<Record<Icons, Drawn>>,
) {
  const fs = yield* FileSystem.FileSystem;
  const { failures, markerOnly } = judge({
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

  const shown: Record<Icons, string[]> = { neutral: [], marker: [] };
  for (const icons of ICONS) {
    for (const side of SIDES) {
      const picture = drawn[icons].pictures[side];
      if (picture === undefined) continue;
      const directory = path.join(OUT, icons);
      const file = path.join(directory, `${item.id}.${side}.png`);
      yield* fs.makeDirectory(directory, { recursive: true });
      yield* fs.writeFile(file, picture);
      shown[icons].push(path.relative(ROOT, file));
    }
  }
  const causes = failures.flatMap((failure) =>
    failure._tag === "NotReached" || failure._tag === "CheckBroke"
      ? [`  cause: ${stackOf(failure.cause).replaceAll("\n", "\n    ")}`]
      : [],
  );
  const set: Icons = failures.every((failure) => markerOnly.has(failure))
    ? "marker"
    : "neutral";
  const pair = [set, ...ICONS]
    .map((icons) => shown[icons])
    .find((files) => files.length > 0);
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
          `  ${describeFailure(failure)}${markerOnly.has(failure) ? " (marker icons)" : ""}`,
      ),
      ...(pair === undefined ? [] : [`  pictures: ${pair.join(" ")}`]),
    ],
    detail: [...causes, ...keys],
  } satisfies Report;
}, Effect.orDie);
