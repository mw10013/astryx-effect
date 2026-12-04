/**
 * The behavior parity cases: each runs one script of steps on both pages,
 * over a parity case drawn by a harness that owns the component's state
 * between a plain `Before` and `After` button, so a case can Tab in and out,
 * and `scripts/parity-behavior.ts` compares what each step leaves. A difference
 * the port means to keep is listed in `intended`, with the rule of #51 that
 * keeps it.
 */
import { CASES, type Node } from "./cases.ts";

/**
 * `{ focus }` focuses the control of that accessible name, so both sides go
 * on from one place after a focus they mean to put apart; `{ press }`
 * focuses it and presses Enter; `{ click }` clicks it, even while it is
 * `aria-disabled`, as a pointer can; `{ type }` types the text where focus
 * is; the rest are Playwright key names.
 */
export type Step =
  | "Tab"
  | "Shift+Tab"
  | "Enter"
  | "Space"
  | "Escape"
  | "Backspace"
  | "ArrowLeft"
  | "ArrowRight"
  | "Home"
  | "End"
  | { readonly focus: string }
  | { readonly press: string }
  | { readonly click: string }
  | { readonly type: string };

/**
 * A difference the case expects. `state` and `focus` name one step. An
 * `aria` entry names a line of the subject's ARIA that one side has and the
 * other lacks, at any step. `isBug` marks one the port should fix.
 */
export type Intended =
  | {
      readonly field: "state" | "focus";
      readonly step: number;
      readonly reason: string;
      readonly isBug?: boolean;
    }
  | {
      readonly field: "aria";
      readonly side: "astryx" | "effect";
      readonly line: string;
      readonly reason: string;
      readonly isBug?: boolean;
    };

export interface BehaviorCase {
  readonly id: string;
  /** The parity case it draws, whose node is a `BehaviorNode`. */
  readonly case: string;
  /**
   * The accessible name of the element whose ARIA each step reads, in
   * whatever role each side gives it. A side that draws none reads no lines,
   * and a case whose subject neither side ever draws fails.
   */
  readonly subject: string;
  readonly steps: readonly Step[];
  readonly intended: readonly Intended[];
}

export type BehaviorNode = Extract<
  Node,
  { readonly component: "Dialog" | "Button" | "TextInput" | "SegmentedControl" }
>;

/**
 * What the harness keeps from the component's messages: whether the dialog
 * is open, how many clicks the button sent, and the input's or the control's
 * value.
 */
export interface Owned {
  readonly isOpen: boolean;
  readonly presses: number;
  readonly value: string;
}

export const initialOwned = (node: BehaviorNode): Owned => ({
  isOpen: false,
  presses: 0,
  value:
    node.component === "TextInput" || node.component === "SegmentedControl"
      ? node.props.value
      : "",
});

/**
 * The case's state field, which both harnesses write to
 * `data-behavior-state` and the script compares at each step.
 */
export const stateOf = (node: BehaviorNode, owned: Owned) => {
  switch (node.component) {
    case "Dialog": {
      return owned.isOpen ? "open" : "closed";
    }
    case "Button": {
      return `pressed ${String(owned.presses)}`;
    }
    case "TextInput":
    case "SegmentedControl": {
      return `value ${owned.value}`;
    }
  }
};

const INITIAL_FOCUS = {
  field: "focus",
  step: 0,
  reason:
    "Astryx focuses the header's title (tabIndex -1); the kit focuses the first field, rule 5 (Dialog.ts)",
} as const;
const TOOLTIP = {
  field: "aria",
  side: "astryx",
  line: '- tooltip "Close"',
  reason:
    "Astryx shows its tooltip on focus; the port draws the native title, rule 4 (Button.ts)",
} as const;

const ROLES = {
  reason:
    "Astryx's segments are radios in a radiogroup, the port's pressed buttons in a group; the kit's RadioGroup draws Astryx's, rule 2",
  isBug: true,
} as const;
const TAB_STOP = {
  reason:
    "Tab reaches Astryx's selected segment but the port's first, and Enter or Space there selects it, rule 2",
  isBug: true,
} as const;
const ARROWS = {
  reason:
    "Astryx's arrow keys move and select, wrapping at the ends; the port's only move focus, rule 2",
  isBug: true,
} as const;
const SEGMENTS = ["Small", "Medium", "Large"];

const segmentRoles = (selected: string): Intended[] => [
  ...[
    '- radiogroup "Size"',
    "required: false",
    ...SEGMENTS.map((name) =>
      name === selected ? `- radio "${name}" [checked]` : `- radio "${name}"`,
    ),
  ].map((line) => ({ field: "aria", side: "astryx", line, ...ROLES }) as const),
  ...[
    '- group "Size"',
    ...SEGMENTS.map((name) =>
      name === selected ? `- button "${name}" [pressed]` : `- button "${name}"`,
    ),
  ].map((line) => ({ field: "aria", side: "effect", line, ...ROLES }) as const),
];

const segmentSteps = (
  field: "state" | "focus",
  steps: readonly number[],
  why: { readonly reason: string; readonly isBug: boolean },
): Intended[] => steps.map((step) => ({ field, step, ...why }));

const DIALOG = "Trash folder?";
const BUTTON = "Save changes";

export const BEHAVIOR_CASES: readonly BehaviorCase[] = [
  {
    id: "dialog-keyboard",
    case: "dialog-modal-width-560",
    subject: DIALOG,
    steps: [
      { press: "Open dialog" },
      { focus: "Close" },
      "Tab",
      "Tab",
      "Tab",
      "Shift+Tab",
      "Escape",
    ],
    intended: [INITIAL_FOCUS, TOOLTIP],
  },
  {
    id: "dialog-escape-over-tooltip",
    case: "dialog-modal-width-560",
    subject: DIALOG,
    steps: [{ press: "Open dialog" }, { focus: "Close" }, "Escape", "Escape"],
    intended: [
      INITIAL_FOCUS,
      TOOLTIP,
      {
        field: "state",
        step: 2,
        reason: "the tooltip's layer takes Astryx's first Escape, rule 4",
      },
      {
        field: "focus",
        step: 2,
        reason: "the port has closed and focus is back on the trigger",
      },
    ],
  },
  {
    id: "dialog-close-button",
    case: "dialog-modal-width-560",
    subject: DIALOG,
    steps: [{ press: "Open dialog" }, { press: "Close" }],
    intended: [INITIAL_FOCUS],
  },
  ...(["button-primary-md", "button-primary-loading"] as const).map((item) => ({
    id: `${item}-keyboard`,
    case: item,
    subject: BUTTON,
    steps: [
      { focus: "Before" },
      "Tab",
      "Enter",
      "Space",
      { click: BUTTON },
      "Tab",
      "Shift+Tab",
    ] satisfies Step[],
    intended: [],
  })),
  ...(
    ["text-input-size-md", "text-input-status-attached-error-message"] as const
  ).map((item) => ({
    id: `${item}-typing`,
    case: item,
    subject: "Name",
    steps: [
      { focus: "Before" },
      "Tab",
      "End",
      { type: " King" },
      "Backspace",
      "Home",
      { type: "Countess " },
      "Tab",
    ] satisfies Step[],
    intended: [],
  })),
  {
    id: "segmented-arrow-keys",
    case: "segmented-size-md",
    subject: "Size",
    steps: [
      { focus: "Before" },
      "Tab",
      "ArrowRight",
      "ArrowRight",
      "ArrowLeft",
      "Tab",
      "Shift+Tab",
    ],
    intended: [
      ...segmentRoles("Medium"),
      ...segmentSteps("focus", [1], TAB_STOP),
      ...segmentSteps("state", [2, 3, 4, 5, 6], ARROWS),
      ...segmentSteps("focus", [2, 3, 4, 6], ARROWS),
    ],
  },
  {
    id: "segmented-enter-space",
    case: "segmented-size-md",
    subject: "Size",
    steps: [{ focus: "Before" }, "Tab", "Enter", "Space"],
    intended: [
      ...segmentRoles("Medium"),
      ...segmentSteps("focus", [1, 2, 3], TAB_STOP),
      ...segmentSteps("state", [2, 3], TAB_STOP),
    ],
  },
  {
    id: "segmented-click",
    case: "segmented-size-md",
    subject: "Size",
    steps: [{ click: "Large" }, { click: "Large" }, "Tab", "Shift+Tab"],
    intended: [
      ...segmentRoles("Large"),
      ...segmentSteps("focus", [0, 1, 3], ROLES),
    ],
  },
];

/** The node a behavior case's parity case draws. */
export const behaviorNode = (caseId: string): BehaviorNode => {
  const node = CASES.find((item) => item.id === caseId)?.node;
  if (
    node?.component !== "Dialog" &&
    node?.component !== "Button" &&
    node?.component !== "TextInput" &&
    node?.component !== "SegmentedControl"
  ) {
    throw new Error(`no behavior node in case ${caseId}`);
  }
  return node;
};

/**
 * With `?behavior=<id>`, the case that page runs, drawn in a box appended to
 * `#cases`.
 */
export const behaviorOf = () => {
  const id = new URLSearchParams(location.search).get("behavior");
  if (id === null) return undefined;
  const behavior = BEHAVIOR_CASES.find((item) => item.id === id);
  if (behavior === undefined) throw new Error(`no behavior case ${id}`);
  const main = document.querySelector("#cases");
  if (main === null) throw new Error("the page has no #cases");
  const box = document.createElement("div");
  box.dataset.behavior = id;
  main.append(box);
  return { case: behavior.case, node: behaviorNode(behavior.case), box };
};
