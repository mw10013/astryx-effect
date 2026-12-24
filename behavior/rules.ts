import { hoverOpens, noticeLeaves } from "./layers.ts";
import {
  all,
  eachActedStep,
  eachStep,
  isEnter,
  isField,
  isFocusless,
  isInText,
  isPointed,
  isPopupOpen,
  isSame,
  listed,
  type Move,
  nameOf,
  onLoad,
  provesUse,
  type Rule,
  show,
} from "./moves.ts";
import { actsOnce, roves, takesEffect } from "./outcomes.ts";
import {
  describeStep,
  isEditable,
  isKey,
  isPress,
  type Miss,
  type Reading,
  type Snapshot,
  type Step,
  type Subject,
  type Trace,
} from "./trace.ts";

export interface Violation {
  readonly rule: RuleName;
  readonly step: number;
  readonly message: string;
}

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
const textKept = eachActedStep(({ step, before, after, state }, trace) => {
  if (step.do === "decorate") {
    return before.text === after.text &&
      show(before.selection) === show(after.selection)
      ? undefined
      : `the app toggled ${step.decoration}, and ${show(before.text)} at ${show(before.selection)} became ${show(after.text)} at ${show(after.selection)}`;
  }
  const typed = typedBy(step);
  if (
    typed === undefined ||
    !isEditable(state) ||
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
 * hidden. Nothing the app draws around a control moves it. With no popup open,
 * neither does the mouse passing over, nor the control turning read-only.
 */
const focusKept = eachStep(({ step, before, after, state }, { subject }) => {
  if (step.do === "decorate") {
    return before.focus.on === after.focus.on
      ? undefined
      : `the app toggled ${step.decoration}, and focus went from ${before.focus.on} to ${after.focus.on}`;
  }
  if (step.do === "lock" && step.to === "disabled") return undefined;
  if (
    (step.do === "hover" || step.do === "leave" || step.do === "lock") &&
    !isPopupOpen(before) &&
    !isPopupOpen(after)
  ) {
    return before.focus.on === after.focus.on
      ? undefined
      : `${describeStep(step)} took focus from ${before.focus.on} to ${after.focus.on}`;
  }
  const pressedNothing =
    isFocusless(subject, step) ||
    ((isPointed(step) || step.do === "pull") && state === "disabled");
  // A press on a control gives it focus, so even from the page it can't end
  // there. A dialog may open with focus on its box.
  const wasOnControl =
    ((isPointed(step) || step.do === "use-up") && after.missed === undefined) ||
    (before.focus.on !== "body" && !before.focus.isBox);
  const hasOpened = after.layers.length > before.layers.length;
  const fell = after.focus.on === "body" || (after.focus.isBox && !hasOpened);
  if (fell) {
    return pressedNothing || step.do === "drag" || !wasOnControl
      ? undefined
      : `focus fell from ${step.do === "use-up" ? step.part : before.focus.on} to ${after.focus.isBox ? "the dialog's box" : "the page"}`;
  }
  return after.focus.isVisible
    ? undefined
    : `focus is on ${after.focus.on}, which is hidden`;
});

/**
 * Enter in the form's text and the submit button submit it, and nothing else
 * does. It posts the value the app holds, and nothing for a disabled
 * field or a port with no form name.
 */
const submitsOnRequest = eachActedStep((move, { subject }) => {
  const { step, before, after, state } = move;
  const [value] = newSubmits(move);
  if (value === undefined) return undefined;
  const { on } = before.focus;
  const isAction =
    subject.acts?.some((part) => part === on) === true ||
    (on.startsWith("own:") && nameOf(subject, on)?.role === "button");
  const isAsked =
    isPress(step, "send") ||
    on === "send" ||
    (isEnter(step) &&
      !isAction &&
      (isField(on) || ["text", "before", "note"].includes(on)));
  if (!isAsked) return `${describeStep(step)} submitted the form`;
  if (state === "disabled" || subject.value.isUnposted === true) {
    return listed(value).length === 0
      ? undefined
      : `a ${state === "disabled" ? "disabled field" : "port with no form name"} posted ${show(value)}`;
  }
  return isSame(value, before.stored) || isSame(value, after.stored)
    ? undefined
    : `posted ${show(value)}, and the app holds ${show(after.stored)}`;
});

const isHoveredOnly = ({ hover }: Subject, { focus, ...at }: Snapshot) =>
  hover === "popup" &&
  at.layers.includes("popup") &&
  !focus.inPopup &&
  focus.on !== "field";

/**
 * A submit posts what the field showed when the user asked for it. Enter in an
 * open list never submits; otherwise Enter and the submit button do, once,
 * unless the field shows text the app hasn't taken.
 */
const submitsShown = eachActedStep((move, trace) => {
  const { step, before, after, state } = move;
  const { subject } = trace;
  if (state === "disabled") return undefined;
  const posted = newSubmits(move);
  const enterInText = isEnter(step) && isInText(trace, before);
  if (posted.length > 1) return `submitted ${String(posted.length)} times`;
  if (
    posted.length === 1 &&
    isEnter(step) &&
    isPopupOpen(before) &&
    !isHoveredOnly(subject, before)
  ) {
    return "Enter in an open list submitted the form";
  }
  const leavesQuery = subject.text?.is === "query" && !enterInText;
  const { shown } = leavesQuery ? after : before;
  const claim = subject.value.reads(shown);
  const [value] = posted;
  if (value !== undefined) {
    if (subject.value.isUnposted === true) return undefined;
    return claim._tag === "Accepted" && isSame(claim.value, value)
      ? undefined
      : `posted ${show(value)} while the field showed ${show(shown)}, ${describeReading(claim)}`;
  }
  const asked =
    isEditable(state) &&
    !isPopupOpen(before) &&
    ((isKey(step, "Enter") &&
      isInText(trace, before) &&
      subject.text?.isMultiline !== true) ||
      isPress(step, "send"));
  return asked && claim._tag === "Accepted" && !isPopupOpen(after)
    ? "nothing was submitted, and no list opened"
    : undefined;
});

const submitHonest = all(submitsOnRequest, submitsShown);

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
const showsValue = all(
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

const EVERY_FIELD_MISSES: readonly Miss[] = [
  {
    why: "a field that stores nothing has nothing to clear",
    when: ({ step, before }) =>
      isPress(step, "clear") && listed(before.stored).length === 0,
  },
  {
    why: "a field that can't be edited can't be cleared",
    when: ({ step, state }) => isPress(step, "clear") && !isEditable(state),
  },
  {
    why: "a disabled field may leave the Tab order",
    when: ({ step, state }) => step.do === "tab-to" && state === "disabled",
  },
];

/**
 * A step finds its part, in every variant, place and state: a clear button to
 * press, a list with rows. One the open popup covers is out of a user's reach
 * too.
 */
const reached = eachStep((move, { subject }) => {
  const { step, state, before, done } = move;
  const stated = subject.misses?.find(({ when }) => when(move));
  const out = Object.entries({
    field: subject.parts.field[0],
    ...Object.fromEntries(
      Object.entries(subject.parts.own ?? {}).map(([name, part]) => [
        `own:${name}`,
        part,
      ]),
    ),
  }).find(
    ([part, name]) => name?.runsOut !== true && before.disabled.includes(part),
  )?.[0];
  const isTheApps = done.some((one) => one.do === "decorate");
  if (
    out !== undefined &&
    isEditable(state) &&
    !before.isHalfPicked &&
    !isTheApps
  ) {
    return `${out} is disabled here. If using it can do that, say runsOut`;
  }
  if (move.after.missed === "covered") return undefined;
  if (move.after.missed === "absent") {
    return stated === undefined &&
      !EVERY_FIELD_MISSES.some(({ when }) => when(move))
      ? `there was nothing to ${describeStep(step)}`
      : stated && {
          proves: [
            `missed: ${stated.why}`,
            ...("part" in step
              ? (step.do === "tab-to" ? ["Enter", "Space"] : ["press"]).flatMap(
                  (by) => provesUse({ by, on: step.part }),
                )
              : []),
          ],
        };
  }
  if (step.do === "use-up") {
    return { proves: [`${step.part} runs out`] };
  }
  return stated === undefined
    ? undefined
    : `subject.ts says this step finds nothing, since ${stated.why}. It did`;
});

const withoutTooltipOnReturn = ({ before, after }: Move) => ({
  ...after,
  layers:
    before.layers.at(-1) === "tooltip"
      ? after.layers
      : after.layers.filter((layer) => layer !== "tooltip"),
});

/**
 * Only Escape or a press outside closes a dialog. A press outside an open list
 * closes the list alone. One Escape closes the top layer alone, changes no
 * value, and gives focus back: from a list to its field, from a dialog to the
 * button that opened it. In a dialog it may first drop text the field hasn't
 * stored, and it always drops a half-picked value first. An alert dialog stays
 * open on a press outside.
 */
const oneLayer = eachActedStep((move, { subject }) => {
  const { step, before, journey } = move;
  const after = withoutTooltipOnReturn(move);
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
  if (isPress(step, "layer") && !after.layers.includes(top)) {
    return `a press on the ${top}'s own text closed it`;
  }
  const isOnPage = ["before", "note", "send", "opener"].includes(
    before.focus.on,
  );
  if (isKey(step, "Escape") && before.isHalfPicked && !isOnPage) {
    return {
      proves: ["Escape drops a value half picked"],
      fault:
        show(after.layers) === show(before.layers) && !after.isHalfPicked
          ? undefined
          : `Escape with a value half picked ${after.isHalfPicked ? "kept it" : `closed the ${top}`}`,
    };
  }
  const isOneLess = show(after.layers) === show(before.layers.slice(0, -1));
  const isOutsidePress = isPress(step, "blank") && top === "popup";
  if (
    isOutsidePress &&
    subject.stayingVariants?.includes(journey.variant) === true
  ) {
    return {
      proves: [`${journey.variant} stays open`],
      fault:
        show(after.layers) === show(before.layers)
          ? undefined
          : `a press outside left ${after.layers.join(" > ") || "nothing"} open`,
    };
  }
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
  const home = {
    dialog: "opener",
    popup:
      isHoveredOnly(subject, before) && after.focus.on !== "field"
        ? before.focus.on
        : "field",
    tooltip:
      subject.hover !== undefined && before.focus.inPopup
        ? "field"
        : before.focus.on,
  }[top];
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
  (isPointed(step) || step.do === "key") &&
  !isPopupOpen(before) &&
  !isPopupOpen(after) &&
  after.flips > 1
    ? "the list opened and closed again"
    : undefined,
);

/** A list closes when Tab takes focus out of it. */
const tabCloses = eachActedStep(({ step, before, after }, { subject }) =>
  isKey(step, "Tab", "Shift+Tab") &&
  !isHoveredOnly(subject, before) &&
  isPopupOpen(before) &&
  isPopupOpen(after) &&
  !after.focus.inPopup &&
  after.focus.on !== before.focus.on
    ? `Tab took focus to ${after.focus.on} and left the list open`
    : undefined,
);

/** A field that can't be edited opens no list, keeps its value, and lets a form submit. */
const readOnly = eachActedStep((move, trace) => {
  const { step, before, after, state } = move;
  if (
    step.do === "lock" &&
    isPopupOpen(after) &&
    trace.subject.popup !== "dialog"
  ) {
    return `a field turned ${step.to} kept its list open`;
  }
  if (isEditable(state)) return undefined;
  if (isPopupOpen(after) && !isPopupOpen(before)) {
    return `a ${state} field opened its list`;
  }
  if (!isSame(before.stored, after.stored)) {
    return `a ${state} field changed its value to ${show(after.stored)}`;
  }
  const showsUnstored = showsStored(after, trace) !== undefined;
  if (before.hasField && before.shown !== after.shown && showsUnstored) {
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
const clear = eachActedStep(({ step, before, after, state }, { subject }) => {
  const pressed =
    isPress(step, "clear") ||
    (isKey(step, "Enter", "Space") && before.focus.on === "clear");
  if (!pressed || !isEditable(state)) return undefined;
  const faultOf = () => {
    if (!isSame(after.stored, subject.value.none)) {
      return `the clear button left ${show(after.stored)}`;
    }
    if (after.shown !== "") {
      return `the clear button left ${show(after.shown)} in the field`;
    }
    return after.focus.on === "field" || after.focus.on === "text"
      ? undefined
      : `the clear button took focus to ${after.focus.on}`;
  };
  return { proves: ["clear"], fault: faultOf() };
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

const alive = all(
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
  "hover-opens": hoverOpens,
  "notice-leaves": noticeLeaves,
  "acts-once": actsOnce,
  roves,
} as const satisfies Readonly<Record<string, Rule>>;
export type RuleName = keyof typeof RULES;

const findingsOf = (trace: Trace) =>
  (Object.keys(RULES) as RuleName[]).flatMap((rule) =>
    RULES[rule](trace).map((finding) => ({ rule, ...finding })),
  );

export const judge = (trace: Trace): readonly Violation[] =>
  findingsOf(trace).flatMap(({ rule, step, fault }) =>
    fault === undefined ? [] : [{ rule, step, message: fault }],
  );

export const judgedIn = (trace: Trace): readonly string[] =>
  findingsOf(trace).flatMap(({ proves = [] }) => proves);
