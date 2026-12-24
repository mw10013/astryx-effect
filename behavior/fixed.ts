import { journeysOf } from "./journeys.ts";
import type { Judged } from "./known.ts";
import {
  describeJourney,
  describeStep,
  isEditable,
  type Journey,
  type State,
  type Step,
  type Subject,
} from "./trace.ts";

const greedyCover = <A>(
  items: readonly (readonly [A, readonly string[]])[],
): readonly A[] => {
  const left = new Set(items.flatMap(([, marks]) => marks));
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

const coverageKeyOf = (step: Step, { variant, state }: Journey) =>
  "part" in step ? `${variant}/${state}` : lockOf(state);

export const spreadOf = (subject: Subject): readonly Journey[] =>
  greedyCover(
    journeysOf(subject).map((journey) => [
      journey,
      [
        `${journey.variant}/${journey.place}/${journey.state}`,
        ...journey.steps.map(
          (step) => `${coverageKeyOf(step, journey)} ${describeStep(step)}`,
        ),
      ],
    ]),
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
  const names = new Set([
    ...spreadOf(subject).map((journey) => describeJourney(subject, journey)),
    ...witnesses,
  ]);
  return {
    journeys: [...names].flatMap((name) => all.get(name) ?? []),
    lostWitnesses: witnesses.filter((name) => !all.has(name)),
  };
};

const kindOf = ({ violation, known }: Judged) =>
  `${violation.rule}: ${violation.message.replaceAll(/"[^"]*"|null|\[[^\]]*\]/gu, "_")} ${known === undefined ? "" : `#${String(known.issue)} ${known.message.source}`}`;

export const missingWitnesses = (
  subject: Subject,
  judged: readonly Judged[],
  witnesses: readonly string[],
): readonly string[] => {
  const kinds = new Map<string, readonly string[]>();
  for (const one of judged) {
    const name = describeJourney(subject, one.trace.journey);
    kinds.set(name, [...(kinds.get(name) ?? []), kindOf(one)]);
  }
  const shown = new Set(witnesses.flatMap((name) => kinds.get(name) ?? []));
  return greedyCover(
    [...kinds].map(([name, all]) => [
      name,
      all.filter((kind) => !shown.has(kind)),
    ]),
  );
};
