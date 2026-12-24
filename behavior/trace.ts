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
 * of the popup, `layer` a text in the top layer, and `own:` a part only this
 * subject has. The rest but `clear` are the page's.
 */
export type Part =
  | "field"
  | "text"
  | "clear"
  | "option"
  | "layer"
  | "before"
  | "note"
  | "send"
  | "opener"
  | "blank"
  | `own:${string}`;

export type Direction = "left" | "right" | "up" | "down";

export type Step =
  /** A mouse press on the part's middle. */
  | { readonly do: "press"; readonly part: Part }
  | { readonly do: "right-press"; readonly part: Part }
  /** The mouse moves onto the part's middle and rests there. */
  | { readonly do: "hover"; readonly part: Part }
  /** The mouse moves off everything and rests there. */
  | { readonly do: "leave" }
  /** A mouse drag from the part's middle to an edge of the window. */
  | { readonly do: "pull"; readonly part: Part; readonly to: Direction }
  /** The part is used until it is disabled or gone, as Next is on the last page. */
  | {
      readonly do: "use-up";
      readonly part: Part;
      readonly by: "press" | "Enter";
    }
  /** The user presses the field, or uses it by key, and gives the file picker these files. */
  | {
      readonly do: "choose";
      readonly by: "press" | "Enter" | "Space";
      readonly files: readonly string[];
    }
  /** The user does nothing. */
  | { readonly do: "wait"; readonly seconds: number }
  /** Tab from the control before the field until the part has focus. */
  | { readonly do: "tab-to"; readonly part: Part }
  /** One key, as Playwright names it: `Shift+Tab`. */
  | { readonly do: "key"; readonly key: string }
  /** Text, key by key. */
  | { readonly do: "type"; readonly text: string }
  /** A mouse drag over the top layer's `data-behavior-text`. */
  | { readonly do: "drag" }
  /** The app turns one of the field's decorations on, or off again. */
  | { readonly do: "decorate"; readonly decoration: string }
  /** The app turns the field read-only or disabled while the user is in it. */
  | { readonly do: "lock"; readonly to: "read-only" | "disabled" };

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
  /**
   * Texts of the box a mouse presses in place of a hidden control, such as a
   * card's. The first in this list that is on the page counts.
   */
  readonly pressedOn?: readonly string[];
  /** Using it enough disables or removes it, as Previous on the first page. */
  readonly runsOut?: boolean;
}

/** What `value.steps` says of an action that leaves the value half picked, such as a range's first day. */
export const HALF_PICKED = Symbol("half picked");

export interface ValueTrait {
  /** What it holds in the states that hold something, and when empty. */
  readonly sample: Value;
  readonly none: Value;
  /** Selector of what shows the value, where the field itself doesn't. Several are joined by `, `. */
  readonly shownBy?: string;
  /** The value a shown text stands for. It is the subject's own reading, never the port's. */
  readonly reads: (shown: string) => Reading;
  /** The value a row of the popup stands for, where `reads` can't tell from its name. */
  readonly picks?: (row: string) => Reading;
  /**
   * What an action stores in a field that shows `from`: a key, such as
   * `ArrowUp`, a `press` or a `pull right`. The cause says on which part, and
   * after which steps. Return `from` for one that must change nothing:
   * undefined leaves the action unjudged. For Enter and Space on an `own`
   * part, the part is `before.focus.on`.
   */
  readonly steps?: (
    from: Value,
    action: string,
    cause: Cause,
  ) => Value | typeof HALF_PICKED | undefined;
  /** The keys that set the value from the field, or from the popup it opens. */
  readonly keys?: readonly string[];
  /** Selector of what the port draws while a value is half picked, such as a range's start. Escape drops that first. */
  readonly halfPickedBy?: string;
  /** The port has no form name, so a form posts nothing for it. */
  readonly isUnposted?: boolean;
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
  /** The page before each step done. */
  readonly seen: readonly Snapshot[];
  readonly step: Step;
  readonly before: Snapshot;
  readonly journey: Journey;
  /** The journey's, or what the app has locked the field to since. */
  readonly state: State;
}

export interface OwnPart extends PartName {
  /** It is in the popup or the notice, so a user opens that first. */
  readonly isInPopup?: boolean;
  /** Using it closes the popup, card or notice it is in. */
  readonly closes?: boolean;
  /** The keys that bring focus to it from the field, where Tab doesn't. */
  readonly reachedBy?: readonly string[];
}

/** A layer, found by a text in it. */
export interface LayerText {
  readonly text: string;
}

/** Controls that share one Tab stop, or a menu's rows. */
export interface Roving {
  /** The names of those the keys reach, in order. */
  readonly names: readonly string[];
  readonly next: string;
  readonly previous: string;
  /** What `next` on the last and `previous` on the first do: stay, wrap round, or leave these. */
  readonly loops: "stay" | "loop" | "leave";
}

/** A step this port gives nothing to act on, on purpose. */
export interface Miss {
  readonly why: string;
  readonly when: (cause: Cause) => boolean;
}

export interface Subject {
  /**
   * Its folder's name: the port's, plus a kind where another mode holds
   * another kind of value, as in `Slider.range`.
   */
  readonly name: string;
  readonly parts: {
    /** More than one name for a group, or where a side draws the closed field as another control. */
    readonly field: readonly PartName[];
    readonly clear?: PartName;
    readonly own?: Readonly<Record<string, OwnPart>>;
  };
  /** Each set of props that changes what the keys do. */
  readonly variants: readonly string[];
  readonly states: readonly State[];
  readonly value: ValueTrait;
  readonly text?: TextTrait;
  /** The role of the layer the field opens. */
  readonly popup?: "listbox" | "grid" | "menu" | "dialog";
  /** Only a right press on the field, or the Menu key, opens the popup. */
  readonly opensOnRightPress?: boolean;
  /** The variants whose popup stays open on a press outside, as an alert dialog does. */
  readonly stayingVariants?: readonly string[];
  /** Pulling this part this way closes the popup or the notice. */
  readonly pullsClosed?: { readonly part: Part; readonly to: Direction };
  /** What hovering the field opens: the popup, or a tooltip or card that focus opens too. */
  readonly hover?:
    | "popup"
    | (LayerText & {
        /** Press, Enter or Space on the field keeps it open once the mouse has left, and the next closes it. */
        readonly pins?: boolean;
      });
  /** A message that using the field shows, and that leaves by itself after so many seconds. */
  readonly notice?: LayerText & { readonly seconds: number };
  /**
   * The parts that do something in the app when pressed, and `option` where
   * the rows do. `effect.ts` calls `field.did` with the part, or the row's
   * name. The page records a followed link, so a link calls nothing.
   */
  readonly acts?: readonly Part[];
  readonly roves?: Roving;
  /** Names of files the field takes, and one it refuses: images end in `.png`, and any other is plain text. */
  readonly files?: {
    readonly good: readonly string[];
    readonly refused?: string;
  };
  /** The variants to draw in a window as wide as a phone. */
  readonly phoneVariants?: readonly string[];
  /**
   * What the app can turn on around the control while the user is in it: an
   * icon, a spinner, an error. `no-clear` turns off what the page draws on.
   */
  readonly decorations: readonly string[];
  /** Steps for what only this port has, run in each place, variant and state, but in the form alone where the field is locked. */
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
  readonly hasNotice: boolean;
  readonly isHalfPicked: boolean;
  /** The field and `own` parts that are on the page and disabled. */
  readonly disabled: readonly string[];
  /** What each action so far did in the app. */
  readonly did: readonly string[];
  /** The row a press on `option` hits. */
  readonly option: Row | null;
  /** The highlighted row, which Enter picks. */
  readonly active: Row | null;
  /** How often the popup opened or closed during the step. */
  readonly flips: number;
  readonly focus: {
    /** A part, `body`, or another element's role and name. */
    readonly on: string;
    readonly name: string;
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
    case "right-press":
    case "hover": {
      return `${step.do.replace("-", " ")} ${step.part}`;
    }
    case "leave": {
      return step.do;
    }
    case "wait": {
      return `wait ${String(step.seconds)} s`;
    }
    case "use-up": {
      return `${step.by} ${step.part} until it is out`;
    }
    case "pull": {
      return `pull ${step.part} ${step.to}`;
    }
    case "choose": {
      return `choose ${step.files.join(" and ")}${step.by === "press" ? "" : ` by ${step.by}`}`;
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
    case "lock": {
      return `app turns it ${step.to}`;
    }
    case "decorate": {
      return `app toggles ${step.decoration}`;
    }
  }
};

export const describeJourney = (subject: Subject, journey: Journey) =>
  `${subject.name}/${journey.variant}/${journey.place}/${journey.state}: ${journey.steps.map(describeStep).join(", ")}`;
