import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Selector",
  description:
    "A labelled select that opens a list of options and sends the one picked.",
  examples: [
    {
      id: "native",
      title: "Native picker",
      description:
        "Touch devices use their built-in picker for this form field.",
      file: "SelectorNative",
    },
    {
      id: "theme",
      title: "Pick",
      description:
        "Picking an option, by click, arrow keys or typing its name, updates the model.",
      file: "SelectorTheme",
    },
    {
      id: "placeholder",
      title: "Placeholder, clear button and disabled option",
      description:
        "With no value the trigger shows the placeholder; a disabled option cannot be picked. The clear button takes the pick away.",
      file: "SelectorPlaceholder",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large.",
      file: "SelectorSizes",
    },
    {
      id: "search",
      title: "Search",
      description:
        "A search field over the list filters it as you type; the first match is highlighted, so Enter picks it. Each option draws its own end content.",
      file: "SelectorSearch",
    },
    {
      id: "sections",
      title: "Sections, icons and descriptions",
      description:
        "Options grouped under headings with a divider between them, and the check before the label. The box shows the picked option's icon.",
      file: "SelectorSections",
    },
    {
      id: "variants",
      title: "Variants and start icon",
      description:
        "The bordered input, and the secondary and ghost boxes for toolbars.",
      file: "SelectorVariants",
    },
    {
      id: "trigger",
      title: "Your own trigger",
      description:
        "A button of your own opens the list, and assistive technology still hears a select.",
      file: "SelectorTrigger",
    },
    {
      id: "default-open",
      title: "Open from the start",
      description:
        "The button gives way to a selector whose list already shows.",
      file: "SelectorDefaultOpen",
    },
    {
      id: "loading",
      title: "Loading and empty",
      description:
        "A spinner while the options load, and your own text for a list without any.",
      file: "SelectorLoading",
    },
    {
      id: "states",
      title: "Read-only and disabled",
      file: "SelectorStates",
    },
  ],
};
