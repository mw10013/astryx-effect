import {
  accepted,
  isPress,
  NOT_TAKEN,
  STATES,
  type Subject,
} from "#behavior/trace.ts";

export const CITIES = [
  { value: "nyc", label: "New York" },
  { value: "lon", label: "London" },
  { value: "par", label: "Paris" },
  { value: "sfo", label: "San Francisco" },
] as const;

const field = { role: "combobox", name: "City" };

export const subject: Subject = {
  name: "Typeahead",
  parts: {
    // Astryx draws a picked value as a button over the input.
    field: [field, { role: "button", name: "City" }],
    clear: { role: "button", name: "Clear" },
  },
  variants: ["plain", "entries-on-focus"],
  states: STATES,
  popup: "listbox",
  text: { is: "query", good: "Lon", unreadable: "zzz" },
  value: {
    sample: "par",
    none: null,
    shownBy: ".astryx-token",
    reads: (shown) => {
      if (shown.trim() === "") return accepted(null);
      const city = CITIES.find(({ label }) => label === shown);
      return city === undefined ? NOT_TAKEN : accepted(city.value);
    },
  },
  misses: [
    {
      why: "a combobox's clear button is for the mouse. Backspace clears by key",
      when: ({ step }) => step.do === "tab-to" && step.part === "clear",
    },
    {
      why: "a list opens for a query, and neither a blank nor the picked city is one",
      when: ({ step, before: { text, layers }, journey }) =>
        isPress(step, "option") &&
        !layers.includes("popup") &&
        (text === " " ||
          (journey.variant === "plain" &&
            (text === "" || CITIES.some(({ label }) => label === text)))),
    },
  ],
  decorations: ["icon", "error", "required", "description", "no-clear"],
  sides: ["effect", "astryx"],
};
