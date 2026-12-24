/** What an app stores for a field: nothing, one value, or several. */
export type Value = string | null | readonly string[];

export type Side = "astryx" | "effect";

export const PLACES = ["form", "dialog"] as const;
export type Place = (typeof PLACES)[number];

export const STATES = [
  "empty",
  "value",
  "read-only",
  "read-only-empty",
  "disabled",
] as const;
export type State = (typeof STATES)[number];

export const isEditable = (state: State) =>
  state === "empty" || state === "value";
const isEmpty = (state: State) =>
  state === "empty" || state === "read-only-empty";

/**
 * A named control. `field` is what a user tabs to, `text` where typed text
 * goes: the same element unless the popup holds the search. `option` is a row
 * of the popup, and `own:` a part only this subject has. The rest but `clear`
 * are the page's.
 */
export type Part =
  | "field"
  | "text"
  | "clear"
  | "option"
  | "before"
  | "note"
  | "send"
  | "opener"
  | "blank"
  | `own:${string}`;

export type Step =
  /** A mouse press on the part's middle. */
  | { readonly do: "press"; readonly part: Part }
  /** Tab from the control before the field until the part has focus. */
  | { readonly do: "tab-to"; readonly part: Part }
  /** One key, as Playwright names it: `Shift+Tab`. */
  | { readonly do: "key"; readonly key: string }
  /** Text, key by key. */
  | { readonly do: "type"; readonly text: string }
  /** A mouse drag over the top layer's `data-behavior-text`. */
  | { readonly do: "drag" }
  /** The app turns one of the field's decorations on, or off again. */
  | { readonly do: "decorate"; readonly decoration: string };

export const isKey = (step: Step, ...names: readonly string[]) =>
  step.do === "key" && names.includes(step.key);
export const isPress = (step: Step, part: Part) =>
  step.do === "press" && step.part === part;

export interface Journey {
  readonly variant: string;
  readonly place: Place;
  readonly state: State;
  readonly steps: readonly Step[];
}

/** What a user reads in a field, as the subject understands it. */
export type Reading =
  | { readonly _tag: "Accepted"; readonly value: Value }
  | { readonly _tag: "NotTaken" };

export const accepted = (value: Value): Reading => ({
  _tag: "Accepted",
  value,
});
export const NOT_TAKEN: Reading = { _tag: "NotTaken" };

export interface PartName {
  readonly role: string;
  readonly name: string;
}

export interface ValueTrait {
  /** What it holds in the states that hold something, and when empty. */
  readonly sample: Value;
  readonly none: Value;
  /** The element that shows the value, where the field itself doesn't. */
  readonly shownBy?: string;
  /** The value a shown text stands for. It is the subject's own reading, never the port's. */
  readonly reads: (shown: string) => Reading;
  /** The value a row of the popup stands for, where `reads` can't tell from its name. */
  readonly picks?: (row: string) => Reading;
  /**
   * What a key stores in a field that shows `from`, where arrow keys and the
   * like step the value. Undefined for a key that steps nothing.
   */
  readonly steps?: (from: Value, key: string) => Value | undefined;
}

export const holdsSeveral = ({ none }: ValueTrait) => Array.isArray(none);

export const NO_VALUE: ValueTrait = {
  sample: null,
  none: null,
  reads: () => accepted(null),
};

export interface TextTrait {
  /** The search in the popup, where typed text goes there and not in the field. */
  readonly search?: PartName;
  /**
   * Whether the text is the value, as in a time field, or a query that looks
   * for one, as in a combobox.
   */
  readonly is: "value" | "query";
  /** A text the field takes. For a query, a part of an option's name. */
  readonly good: string;
  /**
   * The only characters it takes, where it drops others as they are typed: at
   * least three, and the journeys type the first three.
   */
  readonly chars?: string;
  /** One it understands and won't take, such as a time past `max`. */
  readonly refused?: string;
  /** One it can't read. */
  readonly unreadable?: string;
  /** Enter breaks the line, and submits nothing. */
  readonly isMultiline?: boolean;
  /** The variant that offers to create an option, and a text that names an option's value. */
  readonly creates?: { readonly variant: string; readonly text: string };
}

export interface Cause {
  readonly done: readonly Step[];
  readonly step: Step;
  readonly before: Snapshot;
  readonly journey: Journey;
}

/** A step this port gives nothing to act on, on purpose. */
export interface Miss {
  readonly why: string;
  readonly when: (cause: Cause) => boolean;
}

export interface Subject {
  /** Its folder's name, and its port's. */
  readonly name: string;
  readonly parts: {
    /** More than one name for a group, or where a side draws the closed field as another control. */
    readonly field: readonly PartName[];
    readonly clear?: PartName;
    readonly own?: Readonly<Record<string, PartName>>;
  };
  /** Each set of props that changes what the keys do. */
  readonly variants: readonly string[];
  readonly states: readonly State[];
  readonly value: ValueTrait;
  readonly text?: TextTrait;
  /** The role of the layer the field opens. */
  readonly popup?: "listbox" | "grid" | "menu" | "dialog";
  /**
   * What the app can turn on around the control while the user is in it: an
   * icon, a spinner, an error. `no-clear` turns off what the page draws on.
   */
  readonly decorations: readonly string[];
  /** Steps for what only this port has, run in each place, variant and editable state. */
  readonly extra?: readonly (readonly Step[])[];
  /** Any other step that finds nothing to act on breaks a rule, and so does one of these that does. */
  readonly misses?: readonly Miss[];
  readonly sides: readonly Side[];
}

/** A row of the popup, by its accessible name. */
export interface Row {
  readonly name: string;
  readonly isDisabled: boolean;
}

export interface Snapshot {
  /** The text part's text, or null while it isn't on the page. */
  readonly text: string | null;
  readonly selection: readonly [number, number] | null;
  /** What the field shows: its value's element, or else its text. */
  readonly shown: string;
  readonly stored: Value;
  readonly hasField: boolean;
  /** Open layers, the lowest first. */
  readonly layers: readonly ("dialog" | "popup" | "tooltip")[];
  /** The row a press on `option` hits. */
  readonly option: Row | null;
  /** The highlighted row, which Enter picks. */
  readonly active: Row | null;
  /** How often the popup opened or closed during the step. */
  readonly flips: number;
  readonly focus: {
    /** A part, `body`, or another element's role and name. */
    readonly on: string;
    readonly isVisible: boolean;
    /** It is a dialog's own box, not a control in it. */
    readonly isBox: boolean;
    readonly inPopup: boolean;
  };
  /** What each submit so far posted for the field. */
  readonly submits: readonly Value[];
  readonly errors: readonly string[];
  /** The text selected on the page, outside inputs. */
  readonly selected: string;
  readonly missed?: "absent" | "covered";
  /** The page never came to rest. */
  readonly unsettled: boolean;
}

export interface Trace {
  readonly subject: Subject;
  readonly side: Side;
  readonly journey: Journey;
  readonly snapshots: readonly Snapshot[];
}

export const initialValue = (subject: Subject, state: State): Value =>
  isEmpty(state) ? subject.value.none : subject.value.sample;

export const describeStep = (step: Step): string => {
  switch (step.do) {
    case "press": {
      return `press ${step.part}`;
    }
    case "tab-to": {
      return `tab to ${step.part}`;
    }
    case "key": {
      return step.key;
    }
    case "type": {
      return `type "${step.text}"`;
    }
    case "drag": {
      return "drag over text";
    }
    case "decorate": {
      return `app toggles ${step.decoration}`;
    }
  }
};

export const describeJourney = (subject: Subject, journey: Journey) =>
  `${subject.name}/${journey.variant}/${journey.place}/${journey.state}: ${journey.steps.map(describeStep).join(", ")}`;
