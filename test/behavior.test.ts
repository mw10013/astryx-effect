import path from "node:path";

import { NodeFileSystem } from "@effect/platform-node";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { silencesIn } from "#behavior/claims.ts";
import { coverageProblems } from "#behavior/coverage.ts";
import { fixedSetOf } from "#behavior/fixed.ts";
import { judgeAll, problemsOf } from "#behavior/known.ts";
import { DEFAULT_WORKERS, runJobs } from "#scripts/lib/behavior-driver.ts";
import { loadCoverage, loadSubjects } from "#scripts/lib/behavior-registry.ts";

const PAGES = path.join(
  import.meta.dirname,
  "../node_modules/.tmp/astryx-effect-behavior",
);

describe("behavior contract", () => {
  it.effect("judges each port a user can act on, or says why not", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(coverageProblems(yield* loadCoverage()), []);
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  );

  it.live(
    "shows only known failures in the fixed set of journeys",
    () =>
      Effect.gen(function* () {
        const subjects = (yield* loadSubjects()).map((registered) => ({
          ...registered,
          fixed: fixedSetOf(registered.subject, registered.witnesses),
        }));
        const { traces } = yield* runJobs(
          subjects.flatMap(({ subject, fixed }) =>
            fixed.journeys.map((journey) => ({
              side: "effect" as const,
              subject,
              journey,
            })),
          ),
          PAGES,
          DEFAULT_WORKERS,
        );
        const problems = subjects.flatMap(({ subject, known, fixed }) => {
          const mine = traces.filter((trace) => trace.subject === subject);
          return [
            ...fixed.lostWitnesses.map(
              (journey) =>
                `${subject.name}'s witness is no longer a journey: ${journey}`,
            ),
            ...problemsOf(judgeAll(mine, known)),
            ...silencesIn(subject, mine),
          ];
        });
        assert.deepStrictEqual(problems, []);
      }).pipe(Effect.provide(NodeFileSystem.layer)),
    600_000,
  );
});
