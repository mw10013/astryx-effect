import {
  type Cause,
  describeStep,
  holdsSeveral,
  isEditable,
  isKey,
  isPress,
  type Miss,
  type Reading,
  type Snapshot,
  type Step,
  type Trace,
  type Value,
  type ValueTrait,
} from "./trace.ts";

export const LOAD = -1;

export interface Violation {
  readonly rule: RuleName;
  readonly step: number;
  readonly message: string;
}

export interface Move extends Cause {
  readonly index: number;
  readonly after: Snapshot;
}

type Rule = (trace: Trace) => readonly (readonly [number, string])[];
type Judge = (
  move: Move,
  trace: Trace,
) => string | readonly string[] | undefined;

export const movesOf = ({ journey, snapshots }: Trace): readonly Move[] =>
  journey.steps.flatMap((step, index) => {
    const before = snapshots[index];
    const after = snapshots[index + 1];
    return before === undefined || after === undefined
      ? []
      : [
          {
            index,
            done: journey.steps.slice(0, index),
            step,
            before,
            after,
            journey,
          },
        ];
  });

const eachStep =
  (judge: Judge): Rule =>
  (trace) =>
    movesOf(trace).flatMap((move) =>
      [judge(move, trace) ?? []]
        .flat()
        .map((message) => [move.index, message] as const),
    );

const eachActedStep = (judge: Judge): Rule =>
  eachStep((move, trace) =>
    move.after.missed === undefined ? judge(move, trace) : undefined,
  );

const onLoad =
  (judge: (page: Snapshot, trace: Trace) => string | undefined): Rule =>
  (trace) => {
    const [page] = trace.snapshots;
    const message = page === undefined ? undefined : judge(page, trace);
    return message === undefined ? [] : [[LOAD, message]];
  };

const both =
  (...rules: readonly Rule[]): Rule =>
  (trace) =>
    rules.flatMap((rule) => rule(trace));

const show = (value: unknown) => JSON.stringify(value);
const isSame = (a: Value, b: Value) => show(a) === show(b);

const listed = (value: Value): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;
const inOrder = (value: Value) => listed(value).toSorted();

const afterPick = (trait: ValueTrait, held: Value, picked: Value): Value => {
  if (!holdsSeveral(trait)) return picked;
  const others = listed(held);
  const [one = ""] = listed(picked);
  return others.includes(one)
    ? others.filter((other) => other !== one)
    : [...others, one];
};

const isEnter = (step: Step) => isKey(step, "Enter", "Shift+Enter");
const isPopupOpen = ({ layers }: Snapshot) => layers.includes("popup");

const isInText = ({ subject }: Trace, { focus, text }: Snapshot) =>
  focus.on === (subject.text?.search === undefined ? "field" : "text") &&
  text !== null;

const newSubmits = ({ before, after }: Move) =>
  after.submits.slice(before.submits.length);

const describeReading = (reading: Reading) =>
  reading._tag === "Accepted" ? show(reading.value) : "text it has not taken";

const typedBy = (step: Step) =>
  step.do === "type" ? step.text : isKey(step, "Space") ? " " : undefined;

/**
 * Typed text is in the field as typed, at the caret, in place of any
 * selection, less the characters the field says it drops. Nothing the app
 * draws around it changes the text or the caret.
 */
const textKept = eachActedStep(({ step, before, after }, trace) => {
  if (step.do === "decorate") {
    return before.text === after.text &&
      show(before.selection) === show(after.selection)
      ? undefined
      : `the app toggled ${step.decoration}, and ${show(before.text)} at ${show(before.selection)} became ${show(after.text)} at ${show(after.selection)}`;
  }
  const typed = typedBy(step);
  if (
    typed === undefined ||
    !isEditable(trace.journey.state) ||
    !isInText(trace, before) ||
    before.text === null ||
    before.selection === null
  ) {
    return undefined;
  }
  const chars = trace.subject.text?.chars;
  const kept =
    chars === undefined
      ? typed
      : typed
          .split("")
          .filter((letter) => chars.includes(letter))
          .join("");
  const [start, end] = before.selection;
  const expected =
    kept === ""
      ? before.text
      : before.text.slice(0, start) + kept + before.text.slice(end);
  return after.text === expected
    ? undefined
    : `typed ${show(typed)}, expected ${show(expected)}, the field holds ${show(after.text)}`;
});

/**
 * Focus never falls to the page or to a dialog's box, or stays on something
 * hidden. Nothing the app draws around a control moves it.
 */
const focusKept = eachStep(({ step, before, after, journey }) => {
  if (step.do === "decorate") {
    return before.focus.on === after.focus.on
      ? undefined
      : `the app toggled ${step.decoration}, and focus went from ${before.focus.on} to ${after.focus.on}`;
  }
  const pressedNothing =
    isPress(step, "blank") ||
    (step.do === "press" && journey.state === "disabled");
  // A press on a control gives it focus, so even from the page it can't end
  // there. A dialog may open with focus on its box.
  const wasOnControl =
    (step.do === "press" && after.missed === undefined) ||
    (before.focus.on !== "body" && !before.focus.isBox);
  const hasOpened = after.layers.length > before.layers.length;
  const fell = after.focus.on === "body" || (after.focus.isBox && !hasOpened);
  if (fell) {
    return pressedNothing || step.do === "drag" || !wasOnControl
      ? undefined
      : `focus fell from ${before.focus.on} to ${after.focus.isBox ? "the dialog's box" : "the page"}`;
  }
  return after.focus.isVisible
    ? undefined
    : `focus is on ${after.focus.on}, which is hidden`;
});

/**
 * Enter in the form's text and the submit button submit it, and nothing else
 * does. It posts the value the app holds, and nothing for a disabled field.
 */
const submitsOnRequest = eachActedStep((move, { subject }) => {
  const { step, before, after, journey } = move;
  const [value] = newSubmits(move);
  if (value === undefined) return undefined;
  const isAsked =
    isPress(step, "send") ||
    before.focus.on === "send" ||
    (isEnter(step) &&
      ["field", "text", "before", "note"].includes(before.focus.on));
  if (!isAsked) return `${describeStep(step)} submitted the form`;
  if (journey.state === "disabled") {
    return isSame(value, subject.value.none)
      ? undefined
      : `a disabled field posted ${show(value)}`;
  }
  return isSame(value, before.stored) || isSame(value, after.stored)
    ? undefined
    : `posted ${show(value)}, and the app holds ${show(after.stored)}`;
});

/**
 * A submit posts what the field showed when the user asked for it. Enter in an
 * open list never submits; otherwise Enter and the submit button do, once,
 * unless the field shows text the app hasn't taken.
 */
const submitsShown = eachActedStep((move, trace) => {
  const { step, before, after } = move;
  const { subject, journey } = trace;
  if (!isEditable(journey.state)) return undefined;
  const posted = newSubmits(move);
  const enterInText = isEnter(step) && isInText(trace, before);
  if (posted.length > 1) return `submitted ${String(posted.length)} times`;
  if (posted.length === 1 && isEnter(step) && isPopupOpen(before)) {
    return "Enter in an open list submitted the form";
  }
  const leavesQuery = subject.text?.is === "query" && !enterInText;
  const { shown } = leavesQuery ? after : before;
  const claim = subject.value.reads(shown);
  const [value] = posted;
  if (value !== undefined) {
    return claim._tag === "Accepted" && isSame(claim.value, value)
      ? undefined
      : `posted ${show(value)} while the field showed ${show(shown)}, ${describeReading(claim)}`;
  }
  const asked =
    !isPopupOpen(before) &&
    ((isKey(step, "Enter") &&
      isInText(trace, before) &&
      subject.text?.isMultiline !== true) ||
      isPress(step, "send"));
  return asked && claim._tag === "Accepted" && !isPopupOpen(after)
    ? "nothing was submitted, and no list opened"
    : undefined;
});

const submitHonest = both(submitsOnRequest, submitsShown);

const showsStored = (
  { hasField, shown, stored }: Snapshot,
  { subject }: Trace,
) => {
  const reading = subject.value.reads(shown);
  return !hasField ||
    (reading._tag === "Accepted" && isSame(reading.value, stored))
    ? undefined
    : `the app stored ${show(stored)}, the field shows ${show(shown)}`;
};

/**
 * On load, when the app takes a value, and once the user has left, the field
 * shows that value and no older text. A field whose text is the value may keep
 * a text it can't take.
 */
const showsValue = both(
  onLoad(showsStored),
  eachActedStep(({ before, after }, trace) =>
    isSame(before.stored, after.stored) ? undefined : showsStored(after, trace),
  ),
  eachActedStep(({ before, after }, trace) => {
    const { reads } = trace.subject.value;
    const isLeft = !["field", "text", "clear"].includes(after.focus.on);
    const mayKeep =
      trace.subject.text?.is === "value" &&
      reads(after.shown)._tag === "NotTaken";
    return isLeft &&
      !after.focus.inPopup &&
      !mayKeep &&
      isSame(before.stored, after.stored)
      ? showsStored(after, trace)
      : undefined;
  }),
);

/**
 * An action the field offers has its effect. The row a user picks is stored,
 * and in a field of several values it joins or leaves the others. A query
 * narrows the list, and a key that steps the value steps it.
 */
const takesEffect = eachActedStep((move, trace) => {
  const { subject } = trace;
  const { step, before, after, journey } = move;
  if (!isEditable(journey.state)) return undefined;
  const { reads, picks = reads, steps, none } = subject.value;
  const isPickKey =
    isPopupOpen(before) &&
    (isKey(step, "Enter") ||
      (isKey(step, "Space") && !isInText(trace, before)));
  const row = isPress(step, "option")
    ? before.option
    : isPickKey
      ? before.active
      : null;
  if (row !== null) {
    const reading = picks(row.name);
    if (reading._tag === "NotTaken") {
      return `the row ${show(row.name)} stands for no value. Add value.picks`;
    }
    const picked = row.isDisabled
      ? before.stored
      : afterPick(subject.value, before.stored, reading.value);
    return show(inOrder(after.stored)) === show(inOrder(picked))
      ? undefined
      : `picking ${show(row.name)} left ${show(after.stored)}, not ${show(picked)}`;
  }
  const { text } = subject;
  if (
    text?.is === "query" &&
    step.do === "type" &&
    step.text === text.good &&
    after.option !== null &&
    !after.option.name
      .toLowerCase()
      .includes((after.text ?? "").trim().toLowerCase())
  ) {
    return `the list offers ${show(after.option.name)} for ${show(after.text)}`;
  }
  if (step.do !== "key" || before.focus.on !== "field" || isPopupOpen(before)) {
    return undefined;
  }
  const shown = reads(before.shown);
  if (shown._tag === "NotTaken") return undefined;
  const from = isSame(shown.value, none) ? before.stored : shown.value;
  const stepped = steps?.(from, step.key);
  return stepped === undefined || isSame(stepped, after.stored)
    ? undefined
    : `${step.key} in a field that shows ${show(before.shown)} left ${show(after.stored)}, not ${show(stepped)}`;
});

const EVERY_FIELD_MISSES: readonly Miss[] = [
  {
    why: "a field that stores nothing has nothing to clear",
    when: ({ step, before }) =>
      isPress(step, "clear") && listed(before.stored).length === 0,
  },
  {
    why: "a field that can't be edited can't be cleared",
    when: ({ step, journey }) =>
      isPress(step, "clear") && !isEditable(journey.state),
  },
  {
    why: "a disabled field may leave the Tab order",
    when: ({ step, journey }) =>
      step.do === "tab-to" && journey.state === "disabled",
  },
];

/**
 * A step finds its part, in every variant, place and state: a clear button to
 * press, a list with rows. One the open popup covers is out of a user's reach
 * too.
 */
const reached = eachStep((move, { subject }) => {
  const stated = subject.misses?.find(({ when }) => when(move));
  if (move.after.missed === "covered") return undefined;
  if (move.after.missed === "absent") {
    return stated === undefined &&
      !EVERY_FIELD_MISSES.some(({ when }) => when(move))
      ? `there was nothing to ${describeStep(move.step)}`
      : undefined;
  }
  return stated === undefined
    ? undefined
    : `subject.ts says this step finds nothing, since ${stated.why}. It did`;
});

/**
 * Only Escape or a press outside closes a dialog. A press outside an open list
 * closes the list alone. One Escape closes the top layer alone, changes no
 * value, and gives focus back: from a list to its field, from a dialog to the
 * button that opened it. In a dialog it may first drop text the field hasn't
 * stored.
 */
const oneLayer = eachActedStep(({ step, before, after }, { subject }) => {
  const top = before.layers.at(-1);
  if (top === undefined) return undefined;
  if (
    !isKey(step, "Escape") &&
    !isPress(step, "blank") &&
    step.do !== "drag" &&
    before.layers.includes("dialog") &&
    !after.layers.includes("dialog")
  ) {
    return `${describeStep(step)} closed the dialog`;
  }
  const isOneLess = show(after.layers) === show(before.layers.slice(0, -1));
  const isOutsidePress = isPress(step, "blank") && top === "popup";
  if (!isOutsidePress && !isKey(step, "Escape")) return undefined;
  const did = isOutsidePress ? "a press outside" : "Escape";
  const open = before.layers.join(" > ");
  const claim = subject.value.reads(before.shown);
  const storesTypedText =
    claim._tag === "Accepted" && isSame(claim.value, after.stored);
  const hasErased = !isSame(before.stored, after.stored) && !storesTypedText;
  const hasDroppedText =
    !isOutsidePress &&
    top === "dialog" &&
    show(after.layers) === show(before.layers) &&
    (before.shown !== after.shown || before.focus.on !== after.focus.on);
  const home = { dialog: "opener", popup: "field", tooltip: before.focus.on }[
    top
  ];
  const faults: readonly (readonly [boolean, string])[] = [
    [
      hasErased,
      `${did} with ${open} open changed the value from ${show(before.stored)} to ${show(after.stored)}`,
    ],
    [
      hasErased && isOneLess,
      `${did} changed the value and closed the ${top} too`,
    ],
    [
      !hasDroppedText && !isOneLess,
      `${did} with ${open} open left ${after.layers.join(" > ") || "nothing"} open`,
    ],
    [
      !isOutsidePress && isOneLess && after.focus.on !== home,
      `Escape closed the ${top} and gave focus to ${after.focus.on}, not ${home}`,
    ],
  ];
  return faults.flatMap(([isFault, message]) => (isFault ? [message] : []));
});

/** The press or key that opens a popup doesn't close it again. */
const pressOpensOnce = eachActedStep(({ step, before, after }) =>
  (step.do === "press" || step.do === "key") &&
  !isPopupOpen(before) &&
  !isPopupOpen(after) &&
  after.flips > 1
    ? "the list opened and closed again"
    : undefined,
);

/** A list closes when Tab takes focus out of it. */
const tabCloses = eachActedStep(({ step, before, after }) =>
  isKey(step, "Tab", "Shift+Tab") &&
  isPopupOpen(before) &&
  isPopupOpen(after) &&
  !after.focus.inPopup &&
  after.focus.on !== before.focus.on
    ? `Tab took focus to ${after.focus.on} and left the list open`
    : undefined,
);

/** A field that can't be edited opens no list, keeps its value, and lets a form submit. */
const readOnly = eachActedStep((move, trace) => {
  const { step, before, after } = move;
  const { state } = trace.journey;
  if (isEditable(state)) return undefined;
  if (isPopupOpen(after) && !isPopupOpen(before)) {
    return `a ${state} field opened its list`;
  }
  if (!isSame(before.stored, after.stored)) {
    return `a ${state} field changed its value to ${show(after.stored)}`;
  }
  if (before.hasField && after.hasField && before.shown !== after.shown) {
    return `a ${state} field showed ${show(before.shown)}, then ${show(after.shown)}`;
  }
  const asked =
    // Astryx keeps a disabled field in the tab order and holds its Enter on purpose.
    (state !== "disabled" && isKey(step, "Enter") && isInText(trace, before)) ||
    isPress(step, "send");
  return asked && newSubmits(move).length !== 1
    ? `a ${state} field submitted ${String(newSubmits(move).length)} times`
    : undefined;
});

/** Clearing empties the field and leaves focus in it. */
const clear = eachActedStep(({ step, before, after }, trace) => {
  const { subject, journey } = trace;
  const pressed =
    isPress(step, "clear") ||
    (isKey(step, "Enter", "Space") && before.focus.on === "clear");
  if (!pressed || !isEditable(journey.state)) return undefined;
  if (!isSame(after.stored, subject.value.none)) {
    return `the clear button left ${show(after.stored)}`;
  }
  if (after.shown !== "") {
    return `the clear button left ${show(after.shown)} in the field`;
  }
  return after.focus.on === "field" || after.focus.on === "text"
    ? undefined
    : `the clear button took focus to ${after.focus.on}`;
});

const hasFailed = (page: Snapshot, errorsBefore: number) => {
  if (page.unsettled) return "the page never came to rest";
  const error = page.errors[errorsBefore];
  return error === undefined ? undefined : `the page logged ${show(error)}`;
};

const fieldStays = eachStep(({ before, after, journey }, { subject }) => {
  const isPlaceOpen =
    journey.place !== "dialog" || after.layers.includes("dialog");
  const isUnderDialog = subject.popup === "dialog" && isPopupOpen(after);
  return before.hasField && !after.hasField && isPlaceOpen && !isUnderDialog
    ? "the field is gone"
    : undefined;
});

const alive = both(
  onLoad((page) => hasFailed(page, 0)),
  eachStep(({ before, after }) => hasFailed(after, before.errors.length)),
  fieldStays,
);

/** A mouse drag over a layer's text selects it, and the layer stays. */
const dragSelects = eachActedStep(({ step, before, after }) => {
  if (step.do !== "drag") return undefined;
  if (after.layers.length < before.layers.length) {
    return "a drag over text closed the layer";
  }
  return after.selected === "" ? "a drag over text selected none" : undefined;
});

export const RULES = {
  "text-kept": textKept,
  "focus-kept": focusKept,
  "submit-honest": submitHonest,
  "shows-value": showsValue,
  "takes-effect": takesEffect,
  reached,
  "one-layer": oneLayer,
  "press-opens-once": pressOpensOnce,
  "tab-closes": tabCloses,
  "read-only": readOnly,
  clear,
  alive,
  "drag-selects": dragSelects,
} as const satisfies Readonly<Record<string, Rule>>;
export type RuleName = keyof typeof RULES;

export const judge = (trace: Trace): readonly Violation[] =>
  (Object.keys(RULES) as RuleName[]).flatMap((rule) =>
    RULES[rule](trace).map(([step, message]) => ({ rule, step, message })),
  );
