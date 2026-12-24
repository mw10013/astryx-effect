import { LOAD, movesOf } from "./moves.ts";
import { judge, type RuleName, type Violation } from "./rules.ts";
import { type Cause, describeJourney, type Trace } from "./trace.ts";

export interface Known {
  /** The open GitHub issue. */
  readonly issue: number;
  readonly rule: RuleName;
  /** What the rule says of it. */
  readonly message: RegExp;
  /** Whether the bug breaks this step. It must be true of no step that passes. */
  readonly when: (cause: Cause) => boolean;
}

export interface Judged {
  readonly trace: Trace;
  readonly violation: Violation;
  readonly known: Known | undefined;
}

export interface Verdict {
  readonly judged: readonly Judged[];
  readonly passing: readonly {
    readonly trace: Trace;
    readonly step: number;
    readonly known: Known;
  }[];
  readonly unmet: readonly Known[];
}

export const judgeAll = (
  traces: readonly Trace[],
  known: readonly Known[],
): Verdict => {
  const met = new Set<Known>();
  const judged: Judged[] = [];
  const passing: Verdict["passing"][number][] = [];
  for (const trace of traces) {
    const violations = judge(trace);
    const expected = movesOf(trace).flatMap((move) =>
      known
        .filter(({ when }) => when(move))
        .map((entry) => ({ index: move.index, entry })),
    );
    const isOf = (violation: Violation, index: number, entry: Known) =>
      violation.step === index &&
      violation.rule === entry.rule &&
      entry.message.test(violation.message);
    for (const violation of violations) {
      const found = expected.find(({ index, entry }) =>
        isOf(violation, index, entry),
      )?.entry;
      judged.push({ trace, violation, known: found });
    }
    for (const { index, entry } of expected) {
      met.add(entry);
      if (!violations.some((violation) => isOf(violation, index, entry))) {
        passing.push({ trace, step: index, known: entry });
      }
    }
  }
  return {
    judged,
    passing,
    unmet: known.filter((entry) => !met.has(entry)),
  };
};

const where = ({ subject, journey }: Trace, step: number) =>
  `\n    ${describeJourney(subject, journey)} [${step === LOAD ? "on load" : `step ${String(step + 1)}`}]`;

export const problemsOf = ({
  judged,
  passing,
  unmet,
}: Verdict): readonly string[] => {
  const failures = [
    ...judged
      .filter(({ known }) => known === undefined)
      .map(({ trace, violation }) => ({
        what: `${trace.subject.name} breaks ${violation.rule}: ${violation.message}`,
        trace,
        step: violation.step,
      })),
    ...passing.map(({ trace, step, known }) => ({
      what: `${trace.subject.name} declares #${String(known.issue)} (${known.rule}) on a step that passes. Fixed: take it out of known.ts. Not fixed: narrow its \`when\``,
      trace,
      step,
    })),
  ];
  return [
    ...[...Map.groupBy(failures, ({ what }) => what)].map(([what, group]) => {
      const [shortest] = group.toSorted(
        (a, b) => a.trace.journey.steps.length - b.trace.journey.steps.length,
      );
      return `${String(group.length)}x ${what}${shortest === undefined ? "" : where(shortest.trace, shortest.step)}`;
    }),
    ...unmet.map(
      ({ issue, rule }) =>
        `#${String(issue)} (${rule}) is declared, and no journey met it. Take it out of known.ts, or give it a witness`,
    ),
  ];
};
