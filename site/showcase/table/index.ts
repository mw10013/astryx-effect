import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Table",
  description:
    "Rows of data in columns, with sorting, column filters, selection, groups, trees, detail panels, pinned columns, row presses and windowed rows, all of which combine.",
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
        "A column's sortable makes its heading a sort control; a press sends the sortable prop's onSortChange with the next sort, which the Model keeps. sortTableData orders the rows, with a comparator that ranks roles. Press a heading to cycle ascending, descending and unsorted. With isMultiSortEnabled, Shift-press another heading to sort by it next; each sorted heading then shows its rank.",
      file: "TableSort",
    },
    {
      id: "column-filters",
      title: "Column filters",
      description:
        "A column's filter gives its heading a funnel that opens its control: text, a number, options, a date, a time or a list. Apply sends the filtering prop's onFilterChange with the column's new value and Reset clears it; setTableFilter keeps the Model's filters and filterTableData drops the rows that don't match. The status filter starts on Scheduled.",
      file: "TableColumnFilters",
    },
    {
      id: "inline-filters",
      title: "Inline filters",
      description:
        "With variant: inline, each filter's control sits below its heading and filters as it changes. The columns name fields of a PowerSearch config, passed as searchConfig, and may pick an operator; toSearchFilters turns the table's filters into the ones PowerSearch and a server take.",
      file: "TableInlineFilters",
    },
    {
      id: "selection",
      title: "Row selection",
      description:
        "selection adds a checkbox to every row and a select-all checkbox to the header, which shows a dash while some rows are selected; onSelectionChange sends the next keys, which the Model keeps. TableSelectionToolbar shows the bulk actions, the count and Unselect All while a row is selected. getIsItemSelectable leaves the void invoice without a checkbox and getIsItemEnabled freezes the paid one, so select-all leaves both as they are.",
      file: "TableSelection",
    },
    {
      id: "grouped-rows",
      title: "Grouped rows",
      description:
        "groupedRows puts rows under headings that open and close, each with its count. groupBy names a row's group and groupOrder sets which come first; the Model keeps collapsedGroups.",
      file: "TableGroupedRows",
    },
    {
      id: "tree",
      title: "Rows under rows",
      description:
        "tree draws each row's children under it, indented, while its key is in expandedKeys. hasExpandAllControl adds the toggle before the first heading, which opens or closes every branch.",
      file: "TableTreeRows",
    },
    {
      id: "row-expansion",
      title: "Detail panels",
      description:
        "rowExpansion opens a panel under a row, drawn by renderExpanded. hasRowClickExpansion lets a click anywhere on the row open it, and panelVariant muted sets the panel off from the rows.",
      file: "TableRowDetails",
    },
    {
      id: "row-status",
      title: "Row status and row numbers",
      description:
        "rowStatus marks a row with a status icon or a colored dot, each with a label a screen reader reads and a pointer shows. rowIndex numbers the rows.",
      file: "TableRowMarks",
    },
    {
      id: "sticky-columns",
      title: "Pinned columns",
      description:
        "stickyColumns keeps the columns up to region at the start and those from total on at the end while the months scroll between them. A shadow shows on the edge that has columns under it.",
      file: "TablePinnedColumns",
    },
    {
      id: "row-press",
      title: "Press a row to open it",
      description:
        "rowPress sends the pressed row's item, and currentKey marks the row whose details show. The rows are one tab stop: the arrow keys, Home and End move between them, and Enter opens one. getRowRef names each row, so closing the details gives the focus back to theirs.",
      file: "TableRowPress",
    },
    {
      id: "windowed-rows",
      title: "Thousands of rows",
      description:
        "virtualization draws only the rows near the visible ones, in a box with a height of its own. Rows are measured, so long text can wrap. With accessibility grid, Page Down, End and the arrow keys reach every row.",
      file: "TableWindowedRows",
    },
    {
      id: "columns",
      title: "Choose and resize columns",
      description:
        "columnSettings shows the columns whose keys are in activeColumnKeys, in that order. columnResize puts a handle on each edge between columns: drag it, or focus it and press the arrow keys, with Shift for larger steps. Escape cancels a drag.",
      file: "TableChosenColumns",
    },
    {
      id: "pagination",
      title: "Pages",
      description:
        "pagination puts page controls under the table, over it, or both. paginateTableData takes the page's rows, and rowIndex counts on from the pages before.",
      file: "TablePages",
    },
    {
      id: "infinite-scroll",
      title: "Load more on scroll",
      description:
        "infiniteScroll sends onLoadMore as the end of the rows comes into view. The Load more button does the same, for a keyboard and after a load that failed.",
      file: "TableLoadMore",
    },
    {
      id: "windowed-columns",
      title: "Hundreds of columns",
      description:
        "virtualization.columns draws only the columns near the visible ones, with the pinned ones always there. A year of days scrolls past the site's name.",
      file: "TableWideColumns",
    },
    {
      id: "context-menus",
      title: "Row and heading menus",
      description:
        "getContextMenuActions gives each row a menu for a right click or a long press. A sortable heading's menu sorts, and a column adds its own with contextMenuActions. With accessibility grid, Shift+F10 or the Menu key opens the focused row's.",
      file: "TableRowActions",
    },
    {
      id: "combined",
      title: "Groups, a tree, selection and a pinned column",
      description:
        "Every feature reads one list of rows, so they combine. Select-all covers the rows in closed groups and branches too. With accessibility grid, Right opens a group or a branch, Left closes it, and Space selects the row.",
      file: "TableProjectPlan",
    },
    {
      id: "composed",
      title: "Drawn by hand, with a totals footer",
      description:
        "ComposedTable takes no data. Its view gets the header, body, footer, row and cell parts with the table's look on them, for a table whose rows differ, such as an invoice whose total spans two columns.",
      file: "TableInvoice",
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
