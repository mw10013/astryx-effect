import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Table",
  description:
    "Rows of data in columns with proportional and fixed widths, custom cells, sorting, column filters, row selection, dividers, stripes and hover.",
  examples: [
    {
      id: "top-pages",
      title: "Custom cells in a card",
      description:
        "renderCell draws a bar over a count; pixel and proportional set the widths. In a card the table reaches its edges. Hover a row.",
      file: "TableTopPages",
    },
    {
      id: "sort",
      title: "Sortable columns",
      description:
        "sortable makes a heading a sort control; a press sends onSortChange with the next sort, which the Model keeps. sortTableData orders the rows, with a comparator that ranks roles. Press a heading to cycle ascending, descending and unsorted. With isMultiSortEnabled, Shift-press another heading to sort by it next; each sorted heading then shows its rank.",
      file: "TableSort",
    },
    {
      id: "column-filters",
      title: "Column filters",
      description:
        "filter gives a heading a funnel that opens its control: text, a number or a list of options. Apply sends onFilterChange with the column's new value and Reset clears it; setTableFilter keeps the Model's filters and filterTableData drops the rows that don't match. The status filter starts on Scheduled.",
      file: "TableColumnFilters",
    },
    {
      id: "selection",
      title: "Row selection",
      description:
        "onSelectionChange adds a checkbox to every row and a select-all checkbox to the header, which shows a dash while some rows are selected; the Model keeps selectedKeys. TableSelectionToolbar shows the bulk actions, the count and Unselect All while a row is selected. getIsItemSelectable leaves the void invoice without a checkbox and getIsItemEnabled freezes the paid one, so select-all leaves both as they are.",
      file: "TableSelection",
    },
    {
      id: "appearance",
      title: "Density, dividers and stripes",
      description:
        "density sets the padding, dividers draws rows, columns, both or none, and isStriped washes every second row.",
      file: "TableAppearance",
    },
    {
      id: "filter",
      title: "Truncation and an empty state",
      description:
        "textOverflow truncate cuts long text to one line, align end lines up figures, and emptyState shows when no row is left. Type to filter.",
      file: "TableFilter",
    },
  ],
};
