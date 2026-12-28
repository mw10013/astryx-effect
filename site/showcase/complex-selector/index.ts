import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ComplexSelector",
  description:
    "A selector whose popup holds content of your own, such as a slider or a grid, for a pick that a list of options can't express.",
  examples: [
    {
      id: "price-range",
      title: "Price range",
      description:
        "The model holds the applied range, the draft the slider moves, and whether the popup shows. Apply stores the draft and closes; Clear empties the filter; Escape or a press outside drops the draft.",
      file: "ComplexSelectorPriceRange",
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "The bordered input, and the secondary and ghost boxes for toolbars, at the three sizes.",
      file: "ComplexSelectorVariants",
    },
    {
      id: "states",
      title: "States",
      description:
        "An invalid field, a loading one, a read-only one, which opens to show its value, and a disabled one that says why.",
      file: "ComplexSelectorStates",
    },
    {
      id: "trigger",
      title: "Your own trigger",
      description:
        "renderTrigger hangs the popup off a control of your own, without the field around it.",
      file: "ComplexSelectorTrigger",
    },
  ],
};
