#!/usr/bin/env vpx
/**
 * Runs every journey of the behavior subjects (`behavior/`) and judges each
 * trace by the contract's rules. It exits 1 on a violation no `known.ts`
 * declares, on a declared one that passes, on anything `subject.ts` names that
 * no rule judged, and on what `vp test run` needs a witness to show.
 *
 *   vp run behavior --only TimeInput
 *   vp run behavior
 *   vp run behavior --only TimeInput --side both --name before-fix
 *
 * `--side both` also runs real Astryx and lists where the port differs. That
 * is for reading by hand: no difference fails a run.
 *
 * It needs no dev server. Each run writes `.behavior/<name>/`: `summary.md`,
 * and `traces.json` with the page after each step.
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";

import { silencesIn } from "#behavior/claims.ts";
import { firstDifference } from "#behavior/compare.ts";
import { portOf } from "#behavior/coverage.ts";
import { missingWitnesses } from "#behavior/fixed.ts";
import { journeysOf } from "#behavior/journeys.ts";
import { judgeAll, problemsOf } from "#behavior/known.ts";
import {
  describeJourney,
  describeStep,
  type Side,
  type Subject,
  type Trace,
} from "#behavior/trace.ts";

import {
  BehaviorError,
  DEFAULT_WORKERS,
  idOf,
  type Job,
  runJobs,
} from "./lib/behavior-driver.ts";
import { loadCoverage, loadSubjects } from "./lib/behavior-registry.ts";
import { reportFailure } from "./lib/cli.ts";

const OUT = path.join(import.meta.dirname, "../.behavior");

const chooseSubjects = Effect.fn("Behavior.chooseSubjects")(function* (
  only: Option.Option<string>,
) {
  const all = yield* loadSubjects();
  if (Option.isNone(only)) return all;
  const chosen = all.filter(
    ({ subject }) => portOf(subject.name) === only.value,
  );
  if (chosen.length > 0) return chosen;
  const { pending } = yield* loadCoverage();
  return yield* new BehaviorError({
    step: `--only ${only.value}`,
    cause: pending.includes(only.value)
      ? `it ran nothing: ${only.value} is still in behavior/pending. Write behavior/subjects/${only.value}/ first`
      : `it ran nothing: no such subject. The subjects are ${all.map(({ subject }) => subject.name).join(", ")}`,
  });
});

const jobsOf = (subject: Subject, side: Side): readonly Job[] =>
  subject.sides.includes(side)
    ? journeysOf(subject)
        // Astryx has no read-only state for the fields drawn so far.
        .filter(
          ({ state }) => side === "effect" || !state.startsWith("read-only"),
        )
        .map((journey) => ({ subject, side, journey }))
    : [];

const story = ({ journey, snapshots }: Trace) =>
  snapshots.map((snapshot, index) => {
    const step = journey.steps[index - 1];
    return {
      after: step === undefined ? "load" : describeStep(step),
      ...snapshot,
    };
  });

const differencesFrom = (
  ours: readonly Trace[],
  astryx: readonly Trace[],
): readonly string[] => {
  const theirs = new Map(
    astryx.map((trace) => [
      describeJourney(trace.subject, trace.journey),
      trace,
    ]),
  );
  const differences = ours.flatMap((trace) => {
    const name = describeJourney(trace.subject, trace.journey);
    const other = theirs.get(name);
    const first =
      other === undefined ? undefined : firstDifference(trace, other);
    if (first === undefined) return [];
    const step = trace.journey.steps[first.step];
    return [
      {
        name,
        what: `${trace.subject.name} ${first.what} after ${step === undefined ? "load" : describeStep(step)}: effect ${JSON.stringify(first.effect)}, astryx ${JSON.stringify(first.astryx)}`,
      },
    ];
  });
  return [
    "",
    `## Against Astryx: ${String(astryx.length - differences.length)} of ${String(astryx.length)} journeys agree`,
    ...[...Map.groupBy(differences, ({ what }) => what)]
      .toSorted(([, a], [, b]) => b.length - a.length)
      .map(
        ([what, group]) =>
          `- ${String(group.length)}x ${what}\n    ${group[0]?.name ?? ""}`,
      ),
  ];
};

const run = Effect.fn("Behavior.run")(function* (
  only: Option.Option<string>,
  side: "both" | Side,
  name: string,
  workers: number,
) {
  const fs = yield* FileSystem.FileSystem;
  const subjects = yield* chooseSubjects(only);
  const out = path.join(OUT, name);
  yield* fs.remove(out, { recursive: true, force: true });
  yield* fs.makeDirectory(out, { recursive: true });
  const jobs = subjects.flatMap(({ subject }) =>
    (["effect", "astryx"] as const)
      .filter((one) => side === "both" || side === one)
      .flatMap((one) => jobsOf(subject, one)),
  );
  const { traces, millis } = yield* runJobs(
    jobs,
    path.join(out, "pages"),
    workers,
  );
  yield* fs.writeFileString(
    path.join(out, "traces.json"),
    `${JSON.stringify(Object.fromEntries(traces.map((trace) => [idOf(trace), story(trace)])))}\n`,
  );

  const ours = traces.filter((trace) => trace.side === "effect");
  const verdicts = subjects.map(({ subject, known, witnesses }) => {
    const mine = ours.filter((trace) => trace.subject === subject);
    const verdict = judgeAll(mine, known);
    const lacking = missingWitnesses(subject, mine, verdict.judged, witnesses);
    return {
      line: `${subject.name}: ${String(mine.length)} journeys, ${String(verdict.judged.length)} violations, ${String(verdict.judged.filter((one) => one.known !== undefined).length)} of them known`,
      problems:
        mine.length === 0
          ? []
          : [
              ...problemsOf(verdict),
              ...silencesIn(subject, mine),
              ...(lacking.length === 0
                ? []
                : [
                    `${subject.name}: vp test run doesn't show what these journeys do. Add to behavior/subjects/${subject.name}/witnesses.ts:${lacking.map((journey) => `\n    ${JSON.stringify(journey)},`).join("")}`,
                  ]),
            ],
    };
  });
  const problems = verdicts.flatMap((verdict) => verdict.problems);
  const steps = traces.reduce(
    (sum, { journey }) => sum + journey.steps.length,
    0,
  );
  const summary = [
    `${String(traces.length)} journeys, ${String(steps)} steps, on ${String(workers)} pages in ${(millis / 1000).toFixed(1)} s`,
    ...verdicts.map(({ line }) => line),
    "",
    `## Problems: ${String(problems.length)}`,
    ...problems.map((problem) => `- ${problem}`),
    ...(side === "both"
      ? differencesFrom(
          ours,
          traces.filter((trace) => trace.side === "astryx"),
        )
      : []),
  ].join("\n");
  yield* fs.writeFileString(path.join(out, "summary.md"), `${summary}\n`);
  yield* Console.log(summary);
  if (problems.length > 0) process.exitCode = 1;
});

Command.make(
  "behavior",
  {
    only: Flag.String("only").pipe(
      Flag.withDescription("Run the subjects of one port, by its name"),
      Flag.optional,
    ),
    side: Flag.Literals("side", ["effect", "astryx", "both"]).pipe(
      Flag.withDescription("Run the port, Astryx, or both and compare them"),
      Flag.withDefault("effect" as const),
    ),
    name: Flag.String("name").pipe(
      Flag.withDescription("The run's folder under .behavior/"),
      Flag.withDefault("latest"),
    ),
    workers: Flag.Int("workers").pipe(
      Flag.withDescription("How many browser pages run journeys at once"),
      Flag.withDefault(DEFAULT_WORKERS),
    ),
  },
  ({ only, side, name, workers }) => run(only, side, name, workers),
).pipe(
  Command.withDescription(
    "Run the behavior contract's journeys and judge them by its rules",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(["BehaviorError", "PlatformError"], reportFailure),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
