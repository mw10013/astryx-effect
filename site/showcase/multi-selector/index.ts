import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "MultiSelector",
  description:
    "A checkbox dropdown that picks several values and shows them as a count, labels or badges.",
  examples: [
    {
      id: "tags",
      title: "Categories",
      description:
        "Badges in the box, a search that filters the list, a clear button, and an app that offers to create a category the search doesn't find.",
      file: "MultiSelectorTags",
    },
    {
      id: "actions",
      title: "Buttons beside options",
      description:
        "An option's `action` draws a button at the end of its row, and a press emits `PressedAction`. ArrowRight reaches it from the option, and Enter presses it.",
      file: "MultiSelectorActions",
    },
    {
      id: "select-all",
      title: "Select all",
      description: "The app's own button selects every option in its update.",
      file: "MultiSelectorSelectAll",
    },
    {
      id: "displays",
      title: "Count, labels and badges",
      description:
        "Past three labels or badges, the rest of the selection is a count.",
      file: "MultiSelectorDisplays",
    },
    {
      id: "sections",
      title: "Sections",
      description:
        "Options grouped under headings, a divider between groups, a disabled option, and the checkbox at the row's end.",
      file: "MultiSelectorSections",
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "The bordered input, the secondary and ghost boxes for toolbars, a read-only selector, which opens but can't be changed, and a disabled one.",
      file: "MultiSelectorVariants",
    },
  ],
};
