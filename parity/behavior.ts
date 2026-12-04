/**
 * The behavior parity cases: each runs one key script on both pages, over a
 * parity case drawn behind an "Open dialog" button, and `scripts/parity-behavior.ts`
 * compares what each step leaves. A difference the port means to keep is
 * listed in `intended`, with the rule of #51 that keeps it.
 */
import { CASES, type DialogProps } from "./cases.ts";

/**
 * `open` presses Enter on the trigger; `{ focus }` focuses the dialog's
 * button of that name, so both sides go on from one place after a focus
 * they mean to put apart; `{ press }` focuses it and presses Enter; the rest
 * are Playwright key names.
 */
export type Step =
  | "open"
  | "Tab"
  | "Shift+Tab"
  | "Escape"
  | { readonly focus: string }
  | { readonly press: string };

/**
 * A difference the case expects. `isOpen` and `focus` name one step. An
 * `aria` entry names a line of the dialog's ARIA snapshot that one side has
 * and the other lacks, at any step. `isBug` marks one the port should fix.
 */
export type Intended =
  | {
      readonly field: "isOpen" | "focus";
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
  /** The parity case it draws, a modal dialog. */
  readonly case: string;
  readonly steps: readonly Step[];
  readonly intended: readonly Intended[];
}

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
const LIVE_REGION = {
  field: "aria",
  side: "astryx",
  line: "- status",
  isBug: true,
  reason:
    "Astryx Button keeps a polite live region that announces loading; the port only sets aria-busy, rule 2",
} as const;

export const BEHAVIOR_CASES: readonly BehaviorCase[] = [
  {
    id: "dialog-keyboard",
    case: "dialog-modal-width-560",
    steps: [
      "open",
      { focus: "Close" },
      "Tab",
      "Tab",
      "Tab",
      "Shift+Tab",
      "Escape",
    ],
    intended: [INITIAL_FOCUS, TOOLTIP, LIVE_REGION],
  },
  {
    id: "dialog-escape-over-tooltip",
    case: "dialog-modal-width-560",
    steps: ["open", { focus: "Close" }, "Escape", "Escape"],
    intended: [
      INITIAL_FOCUS,
      TOOLTIP,
      LIVE_REGION,
      {
        field: "isOpen",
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
    steps: ["open", { press: "Close" }],
    intended: [INITIAL_FOCUS, LIVE_REGION],
  },
];

/**
 * With `?behavior=<id>`, the case that page runs, drawn in a box appended to
 * `#cases`.
 */
export const behaviorOf = () => {
  const id = new URLSearchParams(location.search).get("behavior");
  if (id === null) return undefined;
  const behavior = BEHAVIOR_CASES.find((item) => item.id === id);
  const item = CASES.find(({ id: caseId }) => caseId === behavior?.case);
  if (behavior === undefined || item?.node.component !== "Dialog") {
    throw new Error(`no behavior case ${id}`);
  }
  const main = document.querySelector("#cases");
  if (main === null) throw new Error("the page has no #cases");
  const box = document.createElement("div");
  box.dataset.behavior = id;
  main.append(box);
  return {
    case: behavior.case,
    props: item.node.props satisfies DialogProps,
    box,
  };
};
