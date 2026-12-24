import {
  holdsSeveral,
  initialValue,
  isEditable,
  type Part,
  type PartName,
  type Place,
  type Row,
  type Snapshot,
  type State,
  type Subject,
  type Value,
} from "./trace.ts";

export const DIALOG_TEXT = "Choose one, then send the form to save it.";

export interface Setting {
  readonly subject: string;
  readonly variant: string;
  readonly place: Place;
  readonly state: State;
}

/** What a subject's `draw` gets on either side. */
export interface FieldSetting {
  readonly variant: string;
  readonly value: Value;
  /** Its form name. */
  readonly name: string;
  readonly isReadOnly: boolean;
  readonly isDisabled: boolean;
  /** Whether the app has opened the subject's layer, for one the app opens. */
  readonly isOpen: boolean;
  /** The subject's decorations that the app has turned on. */
  readonly decorations: readonly string[];
  /** The options the app has added, for a subject that creates them. */
  readonly created: readonly string[];
}

export const readSetting = (): Setting => {
  const query = new URLSearchParams(location.search);
  return Object.fromEntries(query) as unknown as Setting;
};

export const LOCKS = ["read-only", "disabled"] as const;
export type Lock = (typeof LOCKS)[number];

export const fieldSetting = (
  { variant, state }: Setting,
  held: Pick<FieldSetting, "value" | "isOpen" | "decorations" | "created">,
): FieldSetting => ({
  variant,
  ...held,
  name: "field",
  isReadOnly: !isEditable(state) && state !== "disabled",
  isDisabled: state === "disabled",
});

export const startValue = (subject: Subject, { state }: Setting) =>
  initialValue(subject, state);

type PageSnapshot = Omit<Snapshot, "errors" | "missed" | "unsettled">;

export type Spot =
  | { readonly x: number; readonly y: number; readonly width: number }
  | "absent"
  | "covered";

export interface Probe {
  readonly frames: (count: number) => Promise<void>;
  readonly settle: () => Promise<boolean>;
  readonly snapshot: () => PageSnapshot;
  /** The app toggles a decoration, or locks the field. */
  readonly appChanges: (change: string) => boolean;
  readonly focusIsOn: (part: Part) => boolean;
  readonly isPopupOpen: () => boolean;
  readonly middleOf: (part: Part) => Spot;
  readonly isDisabledOrGone: (part: Part) => boolean;
}

/** Chromium's own computed role and name, behind the flag the driver sets. */
interface Named extends Element {
  readonly computedRole: string;
  readonly computedName: string;
}

const PAGE_PARTS = {
  before: { role: "textbox", name: "Before" },
  note: { role: "textbox", name: "Note" },
  send: { role: "button", name: "Send" },
  opener: { role: "button", name: "Open dialog" },
} as const;

const ROWS = {
  listbox: '[role="option"]',
  grid: '[role="gridcell"]',
  menu: '[role^="menuitem"]',
  dialog: "none",
} as const;

const DIALOGS = '[role="dialog"],[role="alertdialog"],dialog';
const NAMED_AND_UNNAMED_TOOLTIPS = '[role="tooltip"],.astryx-tooltip';
const PAGE_DIALOG_TEXT = '[data-behavior-text="frame"]';

const CONTROLS =
  'input:not([type="hidden"]),textarea,button,a[href],img,[role],[tabindex]';

/**
 * The kit moves focus a few frames after a layer opens, changing nothing in
 * between.
 */
const REST_FRAMES = 5;
const MAX_FRAMES = 600;

const stateOf = (element: Element | undefined): string => {
  if (element instanceof HTMLInputElement) {
    return ["checkbox", "radio"].includes(element.type)
      ? String(element.checked)
      : element.value;
  }
  return (
    ["aria-checked", "aria-pressed", "aria-selected", "aria-valuenow"]
      .map((name) => element?.getAttribute(name))
      .find((state) => typeof state === "string") ?? ""
  );
};

export interface Held {
  readonly value: Value;
  readonly did: readonly string[];
}

export const installProbe = (subject: Subject, held: () => Held) => {
  const isShown = (element: Element) =>
    element.checkVisibility({ visibilityProperty: true });
  const { field, clear, own = {} } = subject.parts;
  const search = subject.text?.search;
  const namesOf = (part: Part): readonly PartName[] => {
    switch (part) {
      case "field": {
        return field;
      }
      case "text": {
        return search === undefined ? field : [search];
      }
      case "clear": {
        return clear === undefined ? [] : [clear];
      }
      case "option":
      case "layer":
      case "blank": {
        return [];
      }
      case "before":
      case "note":
      case "send":
      case "opener": {
        return [PAGE_PARTS[part]];
      }
      default: {
        const name = own[part.slice("own:".length)];
        if (name === undefined) throw new Error(`no part ${part}`);
        return [name];
      }
    }
  };
  const is = (element: Element, part: Part) => {
    const { computedRole, computedName } = element as Named;
    return namesOf(part).some(
      ({ role, name }) =>
        computedRole === role && computedName.startsWith(name),
    );
  };
  const secondOrOnlyRow = () => {
    const rows = [
      ...document.querySelectorAll<HTMLElement>(
        subject.popup === undefined ? "none" : ROWS[subject.popup],
      ),
    ].filter(isShown);
    return rows[1] ?? rows[0];
  };
  const rowOf = (element: Element | null | undefined): Row | null =>
    element === null || element === undefined
      ? null
      : {
          name: (element as Named).computedName,
          isDisabled: isDisabled(element),
        };
  const highlightedRow = () => {
    const active = document.activeElement;
    const id = active?.getAttribute("aria-activedescendant");
    if (typeof id === "string")
      return document.querySelector(`#${CSS.escape(id)}`);
    return subject.popup !== undefined &&
      active?.matches(ROWS[subject.popup]) === true
      ? active
      : null;
  };
  const isLargerThanHiddenText = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    return isShown(element) && width > 1 && height > 1;
  };
  const holding = (layer: Subject["hover"]) =>
    layer === undefined || layer === "popup" ? undefined : withText(layer.text);
  const withText = (text: string) =>
    [...document.querySelectorAll<HTMLElement>("body *")].findLast(
      (element) =>
        element.textContent.includes(text) &&
        ![...element.children].some((child) =>
          child.textContent.includes(text),
        ) &&
        isLargerThanHiddenText(element),
    );
  const topLayerText = () =>
    holding(subject.notice) ??
    holding(subject.hover) ??
    (subject.hover === "popup" ? popup() : undefined) ??
    popup()?.querySelector<HTMLElement>("[data-behavior-text]") ??
    document.querySelector<HTMLElement>(PAGE_DIALOG_TEXT) ??
    undefined;
  const find = (part: Part): HTMLElement | undefined => {
    if (part === "option") return secondOrOnlyRow();
    if (part === "layer") return topLayerText();
    return [...document.querySelectorAll<HTMLElement>(CONTROLS)].find(
      (element) => isShown(element) && is(element, part),
    );
  };
  const isDisabled = (element: Element) =>
    element.matches(':disabled,[aria-disabled="true"]');
  const listBox = () => {
    const list = popup();
    return list?.closest('[role="dialog"],[popover]') ?? list;
  };
  const isCoveredFor = (target: Element, x: number, y: number) => {
    const box = listBox();
    return (
      box !== undefined &&
      !box.contains(target) &&
      box.contains(document.elementFromPoint(x, y))
    );
  };
  /** A modal popup takes the roles off all it covers, so no part there is found by name. */
  const isBehindModal = (part: Part) =>
    popup() !== undefined &&
    part !== "option" &&
    part !== "layer" &&
    !part.startsWith("own:") &&
    find("before") === undefined;
  const pageDialog = () =>
    [...document.querySelectorAll(DIALOGS)].find(
      (element) =>
        element.querySelector(PAGE_DIALOG_TEXT) !== null && isShown(element),
    );
  const popup = () =>
    subject.popup === undefined
      ? undefined
      : [
          ...document.querySelectorAll<HTMLElement>(
            subject.popup === "dialog" ? DIALOGS : `[role="${subject.popup}"]`,
          ),
        ].find(
          (element) =>
            isShown(element) &&
            element.querySelector(PAGE_DIALOG_TEXT) === null,
        );

  let isOpen = false;
  let flips = 0;
  let changes = 0;
  const watch = () => {
    const now = popup() !== undefined;
    if (now !== isOpen) flips += 1;
    isOpen = now;
  };
  new MutationObserver(() => {
    changes += 1;
    watch();
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });

  const submits: Value[] = [];
  document.addEventListener(
    "submit",
    (event) => {
      event.preventDefault();
      const posted = new FormData(event.target as HTMLFormElement)
        .getAll("field")
        .map(String);
      submits.push(
        holdsSeveral(subject.value)
          ? posted.filter((value) => value !== "")
          : posted[0] === undefined || posted[0] === ""
            ? null
            : posted[0],
      );
    },
    { capture: true },
  );

  const followed: string[] = [];
  const linkOf = ({ target }: Event) =>
    target instanceof Element ? target.closest<HTMLElement>("a[href]") : null;
  let pressedLink = "";
  // Read before the click closes the menu: a removed link has no computed name.
  window.addEventListener(
    "click",
    (event) => {
      const link = linkOf(event);
      if (link === null) return;
      const on = focusOn(link);
      pressedLink = PARTS.some((part) => part === on) ? on : nameOf(link);
    },
    { capture: true },
  );
  window.addEventListener("click", (event) => {
    if (linkOf(event) === null || event.defaultPrevented) return;
    event.preventDefault();
    followed.push(pressedLink);
  });

  const frame = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  const isAnimating = () =>
    document
      .getAnimations()
      .some(
        (animation) =>
          animation.playState === "running" &&
          animation.effect?.getComputedTiming().endTime !== Infinity,
      );

  const OWN_PARTS: readonly Part[] = [
    "field",
    ...Object.keys(own).map((name) => `own:${name}` as const),
  ];
  const PARTS: readonly Part[] = [
    ...OWN_PARTS,
    "text",
    "clear",
    "before",
    "note",
    "send",
    "opener",
  ];
  const nameOf = (element: Element) => (element as Named).computedName;
  const focusOn = (element: Element): string => {
    if (element === document.body) return "body";
    for (const part of PARTS) {
      if (is(element, part)) return part;
    }
    const { computedRole, computedName } = element as Named;
    return `${computedRole} "${computedName}"`;
  };

  const shownIn = (
    element: Element | undefined,
    text: HTMLInputElement | undefined,
  ) => {
    const { shownBy } = subject.value;
    if (shownBy !== undefined) {
      const elements = [...document.querySelectorAll(shownBy)].filter(isShown);
      if (elements.length > 0) {
        return elements
          .map((one) => one.textContent.trim() || stateOf(one))
          .join(", ");
      }
    }
    if (subject.text === undefined) return stateOf(element);
    return search === undefined ? (text?.value ?? "") : "";
  };

  const uncoveredCorner = (): Spot => {
    const y = innerHeight - 5;
    const x = [innerWidth - 5, 5].find((at) => {
      const there = document.elementFromPoint(at, y);
      return (
        popup()?.contains(there) !== true &&
        (there === null || holding(subject.notice)?.contains(there) !== true)
      );
    });
    return x === undefined ? "covered" : { x, y, width: 0 };
  };

  const disabledParts = () => {
    const controls = [
      ...document.querySelectorAll(':disabled,[aria-disabled="true"]'),
    ].filter(isShown);
    return OWN_PARTS.filter((part) =>
      controls.some((control) => is(control, part)),
    );
  };

  const probe: Probe = {
    frames: async (count) => {
      for (let index = 0; index < count; index += 1) {
        await frame();
        watch();
      }
    },
    settle: async () => {
      let seen = changes;
      let focused = document.activeElement;
      let still = 0;
      for (let index = 0; index < MAX_FRAMES; index += 1) {
        await frame();
        watch();
        const isStill =
          seen === changes &&
          focused === document.activeElement &&
          !isAnimating();
        still = isStill ? still + 1 : 0;
        if (still === REST_FRAMES) return true;
        seen = changes;
        focused = document.activeElement;
      }
      return false;
    },
    appChanges: (change) => {
      const button = document.querySelector<HTMLElement>(
        `[data-behavior-change="${change}"]`,
      );
      button?.click();
      return button !== null;
    },
    focusIsOn: (part) =>
      document.activeElement !== null && is(document.activeElement, part),
    isPopupOpen: () => popup() !== undefined,
    isDisabledOrGone: (part) => {
      const element = find(part);
      return element === undefined || isDisabled(element);
    },
    middleOf: (part) => {
      if (part === "blank") return uncoveredCorner();
      const boxes = namesOf(part).flatMap(({ pressedOn = [] }) => pressedOn);
      const element =
        boxes.map(withText).find((box) => box !== undefined) ?? find(part);
      if (element === undefined) {
        return isBehindModal(part) ? "covered" : "absent";
      }
      element.scrollIntoView({ block: "nearest" });
      const { left, top, width, height } = element.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      return isCoveredFor(element, x, y) ? "covered" : { x, y, width };
    },
    snapshot: () => {
      const text =
        subject.text === undefined
          ? undefined
          : (find("text") as HTMLInputElement | undefined);
      const fieldElement = find("field");
      const active = document.activeElement ?? document.body;
      const list = popup();
      const card = holding(subject.hover);
      const { value, did } = held();
      const taken = flips;
      flips = 0;
      return {
        text: text?.value ?? null,
        selection:
          text === undefined ||
          text.selectionStart === null ||
          text.selectionEnd === null
            ? null
            : [text.selectionStart, text.selectionEnd],
        shown: shownIn(fieldElement, text),
        stored: value,
        hasField: fieldElement !== undefined,
        layers: [
          ...(pageDialog() === undefined ? [] : (["dialog"] as const)),
          ...(list === undefined ? [] : (["popup"] as const)),
          ...(card !== undefined ||
          [...document.querySelectorAll(NAMED_AND_UNNAMED_TOOLTIPS)].some(
            isShown,
          )
            ? (["tooltip"] as const)
            : []),
        ],
        isHalfPicked:
          subject.value.halfPickedBy !== undefined &&
          document.querySelector(subject.value.halfPickedBy) !== null,
        hasNotice: holding(subject.notice) !== undefined,
        disabled: disabledParts(),
        did: [...did, ...followed],
        option: rowOf(secondOrOnlyRow()),
        active: rowOf(highlightedRow()),
        flips: taken,
        focus: {
          on: focusOn(active),
          name: nameOf(active),
          isBox:
            active.matches(DIALOGS) &&
            !active.contains(holding(subject.notice) ?? null),
          isVisible: active === document.body || isShown(active),
          inPopup:
            (listBox() ?? card?.closest("[popover]"))?.contains(active) ??
            false,
        },
        submits: [...submits],
        selected: getSelection()?.toString() ?? "",
      };
    },
  };
  Object.assign(globalThis, { behavior: probe });
};
