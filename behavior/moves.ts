import {
  type Cause,
  isKey,
  type Part,
  type PartName,
  type Snapshot,
  type Step,
  type Subject,
  type Trace,
  type Value,
} from "./trace.ts";

export const LOAD = -1;

/**
 * `proves` names the claims of `subject.ts` it judged (`claims.ts`), and
 * `fault` what is wrong.
 */
export interface Finding {
  readonly proves?: readonly string[];
  readonly fault?: string | undefined;
}
export type Rule = (
  trace: Trace,
) => readonly (Finding & { readonly step: number })[];
type Judge = (
  move: Move,
  trace: Trace,
) => string | readonly string[] | Finding | undefined;

export interface Move extends Cause {
  readonly index: number;
  readonly after: Snapshot;
}

export const movesOf = ({ journey, snapshots }: Trace): readonly Move[] =>
  journey.steps.flatMap((step, index) => {
    const before = snapshots[index];
    const after = snapshots[index + 1];
    const done = journey.steps.slice(0, index);
    return before === undefined || after === undefined
      ? []
      : [
          {
            index,
            done,
            seen: snapshots.slice(0, index),
            state:
              done.findLast((one) => one.do === "lock")?.to ?? journey.state,
            step,
            before,
            after,
            journey,
          },
        ];
  });

const isFinding = (verdict: Finding | readonly string[]): verdict is Finding =>
  !Array.isArray(verdict);

const findingsIn = (verdict: ReturnType<Judge>): readonly Finding[] => {
  if (verdict === undefined) return [];
  if (typeof verdict === "string") return [{ fault: verdict }];
  return isFinding(verdict) ? [verdict] : verdict.map((fault) => ({ fault }));
};

export const eachStep =
  (judge: Judge): Rule =>
  (trace) =>
    movesOf(trace).flatMap((move) =>
      findingsIn(judge(move, trace)).map((finding) => ({
        ...finding,
        step: move.index,
      })),
    );

export const eachActedStep = (judge: Judge): Rule =>
  eachStep((move, trace) =>
    move.after.missed === undefined ? judge(move, trace) : undefined,
  );

export const onLoad =
  (judge: (page: Snapshot, trace: Trace) => string | undefined): Rule =>
  (trace) => {
    const [page] = trace.snapshots;
    const fault = page === undefined ? undefined : judge(page, trace);
    return fault === undefined ? [] : [{ step: LOAD, fault }];
  };

export const all =
  (...rules: readonly Rule[]): Rule =>
  (trace) =>
    rules.flatMap((rule) => rule(trace));

export const show = (value: unknown) => JSON.stringify(value);
export const isSame = (a: Value, b: Value) => show(a) === show(b);

export const listed = (value: Value): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;
export const inOrder = (value: Value) => listed(value).toSorted();

export const isEnter = (step: Step) => isKey(step, "Enter", "Shift+Enter");
export const isPopupOpen = ({ layers }: Snapshot) => layers.includes("popup");

export const isInText = ({ subject }: Trace, { focus, text }: Snapshot) =>
  subject.text !== undefined &&
  focus.on === (subject.text.search === undefined ? "field" : "text") &&
  text !== null;

export const isOn = (step: Step, part: Part) =>
  "part" in step && step.part === part;
export const isPointed = (step: Step) =>
  step.do === "press" || step.do === "right-press";

export const isField = (on: string) => on === "field" || on.startsWith("own:");
export const nameOf = (
  { parts }: Subject,
  part: string,
): PartName | undefined =>
  part === "field" ? parts.field[0] : parts.own?.[part.replace("own:", "")];
export const FOCUSLESS_ROLES = new Set(["image", "img"]);
export const isFocusless = (subject: Subject, step: Step) => {
  const part =
    step.do === "choose" ? "field" : "part" in step ? step.part : undefined;
  if (part === undefined) return false;
  const name = nameOf(subject, part);
  return (
    part === "blank" ||
    part === "layer" ||
    name?.pressedOn !== undefined ||
    FOCUSLESS_ROLES.has(name?.role ?? "")
  );
};

/** The part a step uses, and how: `press`, `right-press`, `pull right`, or the key's name, with Shift+Enter as `Enter`. */
export const useOf = (step: Step, { focus }: Snapshot) => {
  if (step.do === "press" || step.do === "right-press") {
    return { on: step.part, by: step.do };
  }
  if (step.do === "pull") return { on: step.part, by: `pull ${step.to}` };
  return step.do === "key"
    ? { on: focus.on, by: isEnter(step) ? "Enter" : step.key }
    : undefined;
};

export const provesUse = ({
  by,
  on,
}: {
  readonly by: string;
  readonly on: string;
}) => [`${by} on ${on}`, on];
