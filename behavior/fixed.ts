import { claimsOf } from "./claims.ts";
import { journeysOf } from "./journeys.ts";
import type { Judged } from "./known.ts";
import { judgedIn } from "./rules.ts";
import {
  describeJourney,
  describeStep,
  isEditable,
  type Journey,
  type State,
  type Step,
  type Subject,
  type Trace,
} from "./trace.ts";

const greedyCover = <A>(
  items: readonly (readonly [A, readonly string[]])[],
  covered: readonly string[] = [],
): readonly A[] => {
  const left = new Set(items.flatMap(([, marks]) => marks));
  for (const mark of covered) left.delete(mark);
  const picked: A[] = [];
  while (left.size > 0) {
    let best: (typeof items)[number] | undefined;
    let most = 0;
    for (const item of items) {
      const count = new Set(item[1].filter((mark) => left.has(mark))).size;
      if (count > most) {
        best = item;
        most = count;
      }
    }
    if (best === undefined) break;
    picked.push(best[0]);
    for (const mark of best[1]) left.delete(mark);
  }
  return picked;
};

const lockOf = (state: State) =>
  isEditable(state) ? "editable" : state.replace("-empty", "");

const stepMarksOf = (step: Step, { variant, state }: Journey) => {
  if ("part" in step) {
    return [`${variant}/${lockOf(state)} ${describeStep(step)}`];
  }
  return isEditable(state) ? [describeStep(step)] : [];
};

const marksOf = (journey: Journey) => [
  `${journey.variant}/${journey.place}/${journey.state}`,
  ...journey.steps.flatMap((step) => stepMarksOf(step, journey)),
];

/** The fewest journeys that, with the given ones, visit each setting, take each step while the field can be edited, and use each part in each kind of state. */
export const spreadOf = (
  subject: Subject,
  given: readonly Journey[] = [],
): readonly Journey[] =>
  greedyCover(
    journeysOf(subject).map((journey) => [journey, marksOf(journey)]),
    given.flatMap(marksOf),
  );

export interface FixedSet {
  readonly journeys: readonly Journey[];
  readonly lostWitnesses: readonly string[];
}

export const fixedSetOf = (
  subject: Subject,
  witnesses: readonly string[],
): FixedSet => {
  const all = new Map(
    journeysOf(subject).map((journey) => [
      describeJourney(subject, journey),
      journey,
    ]),
  );
  const given = witnesses.flatMap((name) => all.get(name) ?? []);
  return {
    journeys: [...new Set(given), ...spreadOf(subject, given)],
    lostWitnesses: witnesses.filter((name) => !all.has(name)),
  };
};

const kindOf = ({ violation, known }: Judged) =>
  `${violation.rule}: ${violation.message.replaceAll(/"[^"]*"|null|\[[^\]]*\]/gu, "_")} ${known === undefined ? "" : `#${String(known.issue)} ${known.message.source}`}`;

/** The journeys to add, so that the fixed set shows each kind of violation and judges each claim the full run does. */
export const missingWitnesses = (
  subject: Subject,
  traces: readonly Trace[],
  judged: readonly Judged[],
  witnesses: readonly string[],
): readonly string[] => {
  const claims = new Set(claimsOf(subject));
  const kinds = new Map<string, readonly string[]>(
    traces.map((trace) => [
      describeJourney(subject, trace.journey),
      judgedIn(trace).filter((claim) => claims.has(claim)),
    ]),
  );
  for (const one of judged) {
    const name = describeJourney(subject, one.trace.journey);
    kinds.set(name, [...(kinds.get(name) ?? []), kindOf(one)]);
  }
  const shown = new Set(
    fixedSetOf(subject, witnesses).journeys.flatMap(
      (journey) => kinds.get(describeJourney(subject, journey)) ?? [],
    ),
  );
  const missing = greedyCover(
    [...kinds].map(([name, all]) => [
      name,
      all.filter((kind) => !shown.has(kind)),
    ]),
  );
  return missing.length === 0
    ? []
    : [
        ...missing,
        ...missingWitnesses(subject, traces, judged, [
          ...witnesses,
          ...missing,
        ]),
      ];
};
