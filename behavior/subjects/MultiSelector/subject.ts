import { accepted, NOT_TAKEN, STATES, type Subject } from "#behavior/trace.ts";

export const TAGS = [
  { value: "sale", label: "On sale" },
  { value: "new", label: "New arrival" },
  { value: "gift", label: "Present idea" },
  { value: "promo", label: "Discounted" },
] as const;

const valueOf = (label: string) =>
  TAGS.find((tag) => tag.label === label)?.value ?? label;

export const subject: Subject = {
  name: "MultiSelector",
  parts: {
    field: [{ role: "combobox", name: "Tags" }],
    clear: { role: "button", name: "Clear" },
  },
  variants: ["search", "create", "plain"],
  states: STATES,
  popup: "listbox",
  text: {
    search: { role: "combobox", name: "Search options" },
    is: "query",
    good: "Disc",
    unreadable: "zzz",
    creates: { variant: "create", text: "gift" },
  },
  value: {
    sample: ["sale", "new"],
    none: [],
    shownBy: ".astryx-badge",
    reads: (shown) => {
      const labels = shown === "" ? [] : shown.split(", ");
      return labels.some((label) => label.startsWith("+"))
        ? NOT_TAKEN
        : accepted(labels.map(valueOf));
    },
    picks: (row) =>
      accepted([
        /^Create "(?<text>.*)"$/u.exec(row)?.groups?.text ?? valueOf(row),
      ]),
  },
  decorations: [
    "icon",
    "loading",
    "error",
    "required",
    "description",
    "no-clear",
  ],
  sides: ["effect"],
};
