import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import {
  type Coverage,
  coverageProblems,
  portsIn,
} from "#behavior/coverage.ts";
import { fixedSetOf, missingWitnesses, spreadOf } from "#behavior/fixed.ts";
import { journeysOf } from "#behavior/journeys.ts";
import { judgeAll, type Known, problemsOf } from "#behavior/known.ts";
import { subject } from "#behavior/subjects/TimeInput/subject.ts";
import {
  describeJourney,
  describeStep,
  isKey,
  type Journey,
  type Snapshot,
  type Trace,
} from "#behavior/trace.ts";
import { checkRan } from "#scripts/lib/behavior-driver.ts";

const PAGE: Snapshot = {
  text: "10:30 AM",
  selection: [0, 0],
  shown: "10:30 AM",
  stored: "10:30",
  hasField: true,
  layers: [],
  hasNotice: false,
  isHalfPicked: false,
  disabled: [],
  did: [],
  option: null,
  active: null,
  flips: 0,
  focus: {
    on: "field",
    name: "",
    isVisible: true,
    isBox: false,
    inPopup: false,
  },
  submits: [],
  errors: [],
  selected: "",
  unsettled: false,
};
const LOST: Snapshot = { ...PAGE, focus: { ...PAGE.focus, on: "body" } };

const traceOf = (name: string, after: Snapshot): Trace => ({
  subject,
  side: "effect",
  journey: {
    variant: "bounded",
    place: "form",
    state: "value",
    steps: [{ do: "key", key: name }],
  },
  snapshots: [PAGE, after],
});

const TAB_LOSES_FOCUS: Known = {
  issue: 1,
  rule: "focus-kept",
  message: /^focus fell from field to the page$/u,
  when: ({ step }) => isKey(step, "Tab"),
};

describe("known failures", () => {
  const problems = (...traces: readonly Trace[]) =>
    problemsOf(judgeAll(traces, [TAB_LOSES_FOCUS]));

  it("accepts the declared failure", () => {
    assert.deepStrictEqual(problems(traceOf("Tab", LOST)), []);
  });

  it("fails on the same rule broken by another step", () => {
    const [problem, ...rest] = problems(
      traceOf("Tab", LOST),
      traceOf("Home", LOST),
    );
    assert.deepStrictEqual(rest, []);
    assert.match(problem ?? "", /^1x TimeInput breaks focus-kept.*\n.*Home/u);
  });

  it("fails on another rule broken by the declared step", () => {
    const [problem, ...rest] = problems(
      traceOf("Tab", { ...LOST, errors: ["boom"] }),
    );
    assert.deepStrictEqual(rest, []);
    assert.match(problem ?? "", /^1x TimeInput breaks alive/u);
  });

  it("fails on a declared step that passes", () => {
    const [problem, ...rest] = problems(
      traceOf("Tab", LOST),
      traceOf("Tab", PAGE),
    );
    assert.deepStrictEqual(rest, []);
    assert.match(problem ?? "", /^1x TimeInput declares #1 .* that passes/u);
  });

  it("fails on a declaration no journey met", () => {
    const [problem, ...rest] = problems(traceOf("Home", PAGE));
    assert.deepStrictEqual(rest, []);
    assert.match(problem ?? "", /^#1 .* no journey met it/u);
  });
});

describe("coverage", () => {
  const problems = (lists: Partial<Coverage>) =>
    coverageProblems({
      ports: [],
      subjects: [],
      exempt: new Map(),
      pending: [],
      ...lists,
    });

  it("finds a port that uses the kit, listens, or draws one that does", () => {
    assert.deepStrictEqual(
      portsIn(
        new Map([
          ["Knob.ts", 'import * as Kit from "effect/ui/kit/Slider";\n'],
          ["Area.ts", 'h.div.on("click", press)'],
          ["Panel.ts", 'import {\n  Knob,\n} from "./Knob.ts";\n'],
          ["Sheet.ts", 'import { listen } from "./listen.ts";\n'],
          ["listen.ts", 'part.on("keydown", key)'],
          ["Label.ts", 'import type { KnobProps } from "./Knob.ts";\n'],
        ]),
      ),
      ["Area", "Knob", "Panel", "Sheet"],
    );
  });

  it("accepts a port on one list", () => {
    assert.deepStrictEqual(
      problems({
        ports: ["Knob", "Line", "Panel"],
        subjects: ["Knob"],
        exempt: new Map([["Line", "It only draws."]]),
        pending: ["Panel"],
      }),
      [],
    );
  });

  it("accepts a port with a subject for each kind of value", () => {
    assert.deepStrictEqual(
      problems({ ports: ["Knob"], subjects: ["Knob", "Knob.range"] }),
      [],
    );
  });

  it.each([
    ["on no list", { ports: ["Knob"] }, /^Knob has no behavior subject/u],
    [
      "on two lists",
      { ports: ["Knob"], subjects: ["Knob"], pending: ["Knob"] },
      /^Knob is in behavior\/subjects and behavior\/pending/u,
    ],
    ["not in src/", { pending: ["Knob"] }, /src\/ has no such port$/u],
    [
      "exempt for no reason",
      { ports: ["Knob"], exempt: new Map([["Knob", "\n"]]) },
      /gives no reason$/u,
    ],
  ])("fails on a port %s", (_, lists, message) => {
    const [problem, ...rest] = problems(lists);
    assert.deepStrictEqual(rest, []);
    assert.match(problem ?? "", message);
  });
});

describe("the count of journeys", () => {
  const { journey } = traceOf("Tab", PAGE);
  const job = { side: "effect" as const, subject, journey };

  it.effect("accepts a run of all it planned", () =>
    checkRan([job], [traceOf("Tab", PAGE)]),
  );

  it.effect("fails a run that planned none", () =>
    Effect.gen(function* () {
      const { message } = yield* Effect.flip(checkRan([], []));
      assert.match(message, /it has no journeys to run/u);
    }),
  );

  it.effect("fails a run that left one out", () =>
    Effect.gen(function* () {
      const { message } = yield* Effect.flip(checkRan([job], []));
      assert.match(message, /it ran 0 of 1 journeys.*TimeInput/u);
    }),
  );

  it.effect("fails a journey that stopped early", () =>
    Effect.gen(function* () {
      const { message } = yield* Effect.flip(
        checkRan([job], [{ ...traceOf("Tab", PAGE), snapshots: [PAGE] }]),
      );
      assert.match(message, /it stopped before the last step.*TimeInput/u);
    }),
  );
});

describe("the fixed set", () => {
  const named = (journey: Journey) => describeJourney(subject, journey);

  it("visits each setting and takes each step", () => {
    const marks = (journeys: readonly Journey[]) =>
      new Set(
        journeys.flatMap(({ place, state, steps }) => [
          `${place} ${state}`,
          ...steps.map(describeStep),
        ]),
      );
    assert.deepStrictEqual(
      [...marks(spreadOf(subject))].toSorted(),
      [...marks(journeysOf(subject))].toSorted(),
    );
  });

  it("names a witness that is no longer a journey", () => {
    assert.deepStrictEqual(fixedSetOf(subject, ["gone"]).lostWitnesses, [
      "gone",
    ]);
  });

  it("asks for a witness of a kind of violation that has none", () => {
    const spread = new Set(spreadOf(subject).map(named));
    const first = journeysOf(subject).find((one) => !spread.has(named(one)));
    const journey = first ?? traceOf("Tab", LOST).journey;
    const traces = [{ ...traceOf("Tab", LOST), journey }];
    const { judged } = judgeAll(traces, []);
    const missing = (...witnesses: readonly string[]) =>
      missingWitnesses(subject, traces, judged, witnesses);
    const witness = named(journey);
    assert.deepStrictEqual(missing(), [witness]);
    assert.deepStrictEqual(missing(witness), []);
  });
});
