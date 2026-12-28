import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "PowerSearch",
  description:
    "A search bar of filters, each a token made of a field, an operator and a value, for tables and lists that people narrow in many ways.",
  examples: [
    {
      id: "jobs",
      title: "Filter a table",
      description:
        "createPowerSearchConfig gives each field the operators of its type, and applyFilters the rows that match. Type a field's name, or a whole filter such as “status is overdue”. Press a token to edit it. The app's Model holds the filters.",
      file: "PowerSearchJobs",
    },
    {
      id: "operators",
      title: "Your own operators",
      description:
        "A config written by hand: people from a list, a time within limits, a group of filters and an editor of the app's own.",
      file: "PowerSearchOperators",
    },
    {
      id: "sheets",
      title: "Bottom sheets",
      description:
        "A phone gets sheets for the menu and the popover: one lists the filters, one the fields, and one edits a filter. presentation is adaptive unless you set it; here it is bottom-sheet at every width. The filters reach the app on Done.",
      file: "PowerSearchSheets",
    },
    {
      id: "states",
      title: "States",
      description:
        "A read-only filter stays when the others are cleared. With readOnly or disabled, no filter can be changed.",
      file: "PowerSearchStates",
    },
  ],
};
