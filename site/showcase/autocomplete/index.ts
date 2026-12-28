import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Autocomplete",
  description:
    "A text field that suggests completions as you type and keeps whatever you enter. Use Typeahead when the value must be one of the items.",
  examples: [
    {
      id: "job-title",
      title: "Job title",
      description:
        "Type a title or pick a suggestion. Either way, the text is the value.",
      file: "AutocompleteJobTitle",
    },
    {
      id: "search",
      title: "Search box",
      description:
        "In props.mode both, the arrow keys show the highlighted suggestion in the field before you pick it.",
      file: "AutocompleteSearch",
    },
    {
      id: "states",
      title: "Sizes, status and disabled",
      file: "AutocompleteStates",
    },
  ],
};
