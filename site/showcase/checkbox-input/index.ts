import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CheckboxInput",
  description:
    "A labelled checkbox that toggles one on/off value held in your model.",
  examples: [
    {
      id: "terms",
      title: "Controlled",
      description:
        "A click on the box or its label, or Space, toggles it; the model holds the value and the warning follows it.",
      file: "CheckboxInputTerms",
    },
    {
      id: "select-all",
      title: "Indeterminate",
      description:
        "A parent checkbox that shows a mix as indeterminate, and turns every option on or off.",
      file: "CheckboxInputSelectAll",
    },
    {
      id: "states",
      title: "Error, read-only and disabled",
      description:
        "An error while the checkbox is off and a success message once on, a read-only checkbox that keeps focus, and a disabled one with its reason as a title.",
      file: "CheckboxInputStates",
    },
  ],
};
