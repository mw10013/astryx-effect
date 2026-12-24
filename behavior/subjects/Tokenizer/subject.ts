import { accepted, isPress, type Step, type Subject } from "#behavior/trace.ts";

export const TAGS = [
  { value: "linen", label: "Linen" },
  { value: "wool", label: "Wool" },
  { value: "gift", label: "Present idea" },
  { value: "sale", label: "On sale" },
  { value: "new", label: "New arrival" },
] as const;

const valueOf = (label: string) =>
  TAGS.find((tag) => tag.label === label)?.value ?? label;

const FIELD: Step = { do: "tab-to", part: "field" };
const keys = (...names: readonly string[]): readonly Step[] =>
  names.map((key) => ({ do: "key", key }));

export const subject: Subject = {
  name: "Tokenizer",
  parts: {
    field: [{ role: "combobox", name: "Tags" }],
    clear: { role: "button", name: "Clear all" },
    own: { remove: { role: "button", name: "Remove Linen" } },
  },
  variants: ["plain", "create", "entries-on-focus"],
  states: ["empty", "value", "disabled"],
  popup: "listbox",
  text: {
    is: "query",
    good: "Pres",
    unreadable: "zzz",
    creates: { variant: "create", text: "gift" },
  },
  value: {
    sample: ["linen", "wool"],
    none: [],
    shownBy: ".astryx-token",
    reads: (shown) =>
      accepted(shown.trim() === "" ? [] : shown.split(", ").map(valueOf)),
    picks: (row) =>
      accepted([
        /^Create "(?<text>.*)"$/u.exec(row)?.groups?.text ?? valueOf(row),
      ]),
    steps: (from, action, { step, before }) => {
      if (!Array.isArray(from)) return undefined;
      const tags = from as readonly string[];
      if (isPress(step, "own:remove")) {
        return tags.filter((tag) => tag !== "linen");
      }
      return action === "Backspace" && before.text === ""
        ? tags.slice(0, -1)
        : undefined;
    },
  },
  misses: [
    {
      why: "Escape closed the page's dialog, as no list was open",
      when: ({ step, before, journey }) =>
        journey.place === "dialog" &&
        (isPress(step, "clear") || isPress(step, "field")) &&
        !before.layers.includes("dialog"),
    },
    {
      why: "the clear and remove buttons are for the mouse. Backspace removes by key",
      when: ({ step }) =>
        step.do === "tab-to" &&
        (step.part === "clear" || step.part === "own:remove"),
    },
    {
      why: "only a token that is there, in a field that can be edited, can be removed",
      when: ({ step, before, state }) =>
        isPress(step, "own:remove") &&
        (state === "disabled" ||
          !Array.isArray(before.stored) ||
          !before.stored.includes("linen")),
    },
    {
      why: "a list opens for a query, and a blank is none",
      when: ({ step, before: { text, layers }, journey }) =>
        isPress(step, "option") &&
        !layers.includes("popup") &&
        (text === " " ||
          (journey.variant !== "entries-on-focus" && text === "")),
    },
  ],
  decorations: ["error"],
  extra: [
    [FIELD, ...keys("Backspace")],
    [FIELD, ...keys("Backspace", "Backspace")],
    [FIELD, ...keys("ArrowLeft", "Backspace")],
    [FIELD, ...keys("ArrowLeft", "ArrowLeft", "Delete")],
    [FIELD, ...keys("ArrowLeft", "Escape")],
    [FIELD, ...keys("ArrowLeft", "Tab")],
    [FIELD, { do: "type", text: "Pres" }, ...keys("Enter", "Backspace")],
    [FIELD, { do: "type", text: "Pres" }, { do: "press", part: "own:remove" }],
  ],
  sides: ["effect"],
};
