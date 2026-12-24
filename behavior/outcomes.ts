import {
  all,
  eachActedStep,
  inOrder,
  isEnter,
  isField,
  isInText,
  isPopupOpen,
  isSame,
  listed,
  type Move,
  nameOf,
  provesUse,
  type Rule,
  show,
  useOf,
} from "./moves.ts";
import {
  describeStep,
  HALF_PICKED,
  holdsSeveral,
  isEditable,
  isKey,
  isPress,
  type Snapshot,
  type Subject,
  type Trace,
  type Value,
  type ValueTrait,
} from "./trace.ts";

const TEXT_ROLES = new Set(["textbox", "searchbox", "combobox", "spinbutton"]);

const pickedRow = ({ step, before }: Move, trace: Trace) => {
  if (isPress(step, "option")) return before.option;
  const isPickKey =
    (trace.subject.popup === "menu" ? isEnter(step) : isKey(step, "Enter")) ||
    (isKey(step, "Space") && !isInText(trace, before));
  return isPickKey && isPopupOpen(before) ? before.active : null;
};
const provesPick = ({ step }: Move) => [
  `${step.do === "key" ? step.key : step.do} on option`,
];

const opensPopup = eachActedStep((move, { subject }) => {
  const { step, before, after, state } = move;
  const { popup, text, opensOnRightPress = false } = subject;
  if (
    popup === undefined ||
    (text !== undefined && text.search === undefined) ||
    !isEditable(state) ||
    isPopupOpen(before) ||
    after.flips > 1
  ) {
    return undefined;
  }
  const use = useOf(step, before);
  const openers = opensOnRightPress
    ? ["right-press", "ContextMenu", "Shift+F10"]
    : ["press", "Enter", "Space"];
  if (use?.on !== "field" || !openers.includes(use.by)) return undefined;
  return {
    proves: provesUse(use),
    fault: isPopupOpen(after)
      ? undefined
      : `${describeStep(step)} opened nothing`,
  };
});

const takesFiles = eachActedStep(({ step, before, after, state }, trace) => {
  const { files, value } = trace.subject;
  if (step.do !== "choose" || files === undefined || !isEditable(state)) {
    return undefined;
  }
  const isRefused = step.files.some((name) => name === files.refused);
  const picked = holdsSeveral(value) ? step.files : (step.files[0] ?? null);
  const taken = isRefused ? before.stored : picked;
  return {
    proves: [
      ...provesUse({ by: step.by, on: "field" }),
      isRefused ? "a refused file" : "a good file",
    ],
    fault: isSame(after.stored, taken)
      ? undefined
      : `choosing ${step.files.join(" and ")} left ${show(after.stored)}, not ${show(taken)}`,
  };
});

const pullsClosed = eachActedStep(({ step, before, after, state }, trace) => {
  const { pullsClosed: pull } = trace.subject;
  if (
    pull === undefined ||
    step.do !== "pull" ||
    step.part !== pull.part ||
    step.to !== pull.to ||
    !isEditable(state) ||
    !(isPopupOpen(before) || before.hasNotice)
  ) {
    return undefined;
  }
  return {
    proves: [describeStep(step)],
    fault:
      isPopupOpen(after) || after.hasNotice
        ? `${describeStep(step)} left the layer open`
        : undefined,
  };
});

const isLayerOpen = (
  { popup, notice }: Subject,
  { layers, hasNotice }: Snapshot,
) => {
  if (popup !== undefined) return layers.includes("popup");
  return notice === undefined ? layers.includes("tooltip") : hasNotice;
};

const closesLayer = eachActedStep((move, trace) => {
  const { step, before, after, state } = move;
  const { subject } = trace;
  if (!isEditable(state) || !isLayerOpen(subject, before)) return undefined;
  const use = useOf(step, before);
  const isCloser =
    use !== undefined &&
    ["press", "Enter", "Space"].includes(use.by) &&
    subject.parts.own?.[use.on.replace("own:", "")]?.closes === true;
  const row = subject.popup === "menu" ? pickedRow(move, trace) : null;
  if (!isCloser && row?.isDisabled !== false) return undefined;
  return {
    ...(isCloser && { proves: provesUse(use) }),
    fault: isLayerOpen(subject, after)
      ? `${describeStep(step)} left the layer open`
      : undefined,
  };
});

const afterPick = (trait: ValueTrait, held: Value, picked: Value): Value => {
  if (!holdsSeveral(trait)) return picked;
  const others = listed(held);
  const [one = ""] = listed(picked);
  return others.includes(one)
    ? others.filter((other) => other !== one)
    : [...others, one];
};

const picksRow = eachActedStep((move, trace) => {
  const { before, after, state } = move;
  const { value, acts } = trace.subject;
  const row = pickedRow(move, trace);
  if (row === null || acts?.includes("option") === true || !isEditable(state)) {
    return undefined;
  }
  const { reads, picks = reads } = value;
  const reading = picks(row.name);
  if (reading._tag === "NotTaken") {
    return `the row ${show(row.name)} stands for no value. Add value.picks`;
  }
  const picked = row.isDisabled
    ? before.stored
    : afterPick(value, before.stored, reading.value);
  return {
    ...(!row.isDisabled && { proves: provesPick(move) }),
    fault:
      show(inOrder(after.stored)) === show(inOrder(picked))
        ? undefined
        : `picking ${show(row.name)} left ${show(after.stored)}, not ${show(picked)}`,
  };
});

const narrowsList = eachActedStep(({ step, after, state }, { subject }) =>
  isEditable(state) &&
  subject.text?.is === "query" &&
  step.do === "type" &&
  step.text === subject.text.good &&
  after.option !== null &&
  !after.option.name
    .toLowerCase()
    .includes((after.text ?? "").trim().toLowerCase())
    ? `the list offers ${show(after.option.name)} for ${show(after.text)}`
    : undefined,
);

const setsValue = eachActedStep((move, trace) => {
  const { step, before, after, state } = move;
  const { reads, steps, none } = trace.subject.value;
  const use = useOf(step, before);
  if (
    steps === undefined ||
    use === undefined ||
    !isEditable(state) ||
    !isField(use.on) ||
    (use.on === "field" && isPopupOpen(before)) ||
    pickedRow(move, trace) !== null
  ) {
    return undefined;
  }
  const shown = reads(before.shown);
  if (shown._tag === "NotTaken") return undefined;
  const from = isSame(shown.value, none) ? before.stored : shown.value;
  const stepped = steps(from, use.by, move);
  if (stepped === undefined) return undefined;
  const isHalf = stepped === HALF_PICKED;
  const wanted = isHalf ? before.stored : stepped;
  const isRight =
    isSame(wanted, after.stored) && (!isHalf || after.isHalfPicked);
  return {
    ...((isHalf || !isSame(wanted, before.stored)) && {
      proves: [...provesUse(use), `${use.by} sets the value`],
    }),
    fault: isRight
      ? undefined
      : `${describeStep(step)} in a field that shows ${show(before.shown)} left ${show(after.stored)}, not ${isHalf ? "a value half picked" : show(wanted)}`,
  };
});

const focusesText = eachActedStep(({ step, after, state }, { subject }) => {
  if (
    step.do !== "press" ||
    !step.part.startsWith("own:") ||
    !TEXT_ROLES.has(nameOf(subject, step.part)?.role ?? "") ||
    state === "disabled"
  ) {
    return undefined;
  }
  return {
    proves: provesUse({ by: "press", on: step.part }),
    fault:
      after.focus.on === step.part
        ? undefined
        : `${describeStep(step)} left focus on ${after.focus.on}`,
  };
});

export const takesEffect: Rule = all(
  opensPopup,
  takesFiles,
  pullsClosed,
  closesLayer,
  picksRow,
  narrowsList,
  setsValue,
  focusesText,
);

/** A press, Enter or Space (on a link, not Space) does what the part is for, once, and nothing else does. */
export const actsOnce = eachActedStep((move, trace) => {
  const { step, before, after, state } = move;
  const { subject } = trace;
  const { acts } = subject;
  if (acts === undefined || step.do === "use-up") return undefined;
  const does = (on: string) => acts.some((part) => part === on);
  const use = useOf(step, before);
  const isRowPick = does("option") && pickedRow(move, trace) !== null;
  const row = isRowPick ? pickedRow(move, trace) : null;
  const isUsed =
    use !== undefined &&
    ["press", "Enter", "Space"].includes(use.by) &&
    does(use.on) &&
    !(use.by === "Space" && nameOf(subject, use.on)?.role === "link") &&
    state !== "disabled";
  const acted = isUsed ? [use.on] : [];
  const expected = row === null ? acted : row.isDisabled ? [] : [row.name];
  const did = after.did.slice(before.did.length);
  return {
    ...(expected.length > 0 && {
      proves:
        row === null && use !== undefined ? provesUse(use) : provesPick(move),
    }),
    fault:
      show(did) === show(expected)
        ? undefined
        : `${describeStep(step)} did ${did.join(", ") || "nothing"}, not ${expected.join(", ") || "nothing"}`,
  };
});

const isNameWithState = (shown: string, name: string) =>
  shown === name || shown.startsWith(`${name},`);

/** Arrow keys move to the next or previous control or row, Home to the first and End to the last. */
export const roves = eachActedStep(
  ({ step, before, after, state }, { subject }) => {
    if (
      subject.roves === undefined ||
      step.do !== "key" ||
      state === "disabled"
    ) {
      return undefined;
    }
    const { names, next, previous, loops } = subject.roves;
    const at = ({ active, focus }: Snapshot) => {
      const on = active?.name ?? focus.name;
      return names.find((name) => isNameWithState(on, name)) ?? on;
    };
    const from = names.indexOf(at(before));
    if (from === -1) return undefined;
    const last = names.length - 1;
    const past = (stays: number, wraps: number) =>
      ({ stay: stays, loop: wraps, leave: undefined })[loops];
    const to = {
      [next]: from === last ? past(last, 0) : from + 1,
      [previous]: from === 0 ? past(0, last) : from - 1,
      Home: 0,
      End: last,
    }[step.key];
    if (to === undefined) return undefined;
    return {
      proves: [
        `focus on ${show(names[to])}`,
        ...(to === from ? [] : [`${step.key} moves focus`]),
      ],
      fault:
        at(after) === names[to]
          ? undefined
          : `${step.key} on ${show(at(before))} went to ${show(at(after))}, not ${show(names[to])}`,
    };
  },
);
