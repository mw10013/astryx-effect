import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import { Section } from "astryx-effect/Section.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { makeToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

const Category = Schema.Literals([
  "Layout",
  "Forms",
  "Navigation",
  "Feedback",
  "Data",
]);
type Category = typeof Category.Type;

const Filter = Schema.Literals(["All", ...Category.literals]);
type Filter = typeof Filter.Type;

const SortOrder = Schema.Literals(["A-Z", "Z-A", "Newest"]);
type SortOrder = typeof SortOrder.Type;

const FilterGroup = makeToggleButtonGroup({ value: Filter });

interface LibraryItem {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly category: Category;
}

const ITEM_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const ITEMS: readonly LibraryItem[] = [
  {
    id: 1,
    name: "Stack",
    description:
      "Vertical and horizontal stack layouts with configurable gap and alignment.",
    category: "Layout",
  },
  {
    id: 2,
    name: "Grid",
    description:
      "Responsive grid container with auto-fit columns and gap control.",
    category: "Layout",
  },
  {
    id: 3,
    name: "Card",
    description:
      "Surface container with optional padding, border, and shadow variants.",
    category: "Layout",
  },
  {
    id: 4,
    name: "Center",
    description: "Centers its child both horizontally and vertically.",
    category: "Layout",
  },
  {
    id: 5,
    name: "Section",
    description: "Semantic page section with optional heading and divider.",
    category: "Layout",
  },
  {
    id: 6,
    name: "Collapsible",
    description: "Expandable region with animated height transition.",
    category: "Layout",
  },
  {
    id: 7,
    name: "TextInput",
    description:
      "Single-line text field with label, placeholder, and validation states.",
    category: "Forms",
  },
  {
    id: 8,
    name: "TextArea",
    description: "Multi-line text field with auto-resize and character count.",
    category: "Forms",
  },
  {
    id: 9,
    name: "CheckboxInput",
    description: "Checkbox with label, indeterminate state, and group support.",
    category: "Forms",
  },
  {
    id: 10,
    name: "RadioList",
    description: "Group of radio buttons with accessible fieldset wrapper.",
    category: "Forms",
  },
  {
    id: 11,
    name: "Switch",
    description: "Toggle switch for binary on/off settings.",
    category: "Forms",
  },
  {
    id: 12,
    name: "Selector",
    description:
      "Dropdown or inline option selector with single and multi-select modes.",
    category: "Forms",
  },
  {
    id: 13,
    name: "TabList",
    description:
      "Horizontal tab navigation with underline indicator and keyboard support.",
    category: "Navigation",
  },
  {
    id: 14,
    name: "TopNav",
    description: "Application top bar with logo, nav links, and action slots.",
    category: "Navigation",
  },
  {
    id: 15,
    name: "SideNav",
    description:
      "Vertical sidebar navigation with collapsible groups and active states.",
    category: "Navigation",
  },
  {
    id: 16,
    name: "Breadcrumbs",
    description: "Path trail navigation with separator and truncation support.",
    category: "Navigation",
  },
  {
    id: 17,
    name: "Pagination",
    description:
      "Page navigation with prev/next controls and page count display.",
    category: "Navigation",
  },
  {
    id: 18,
    name: "MobileNav",
    description: "Slide-out navigation drawer for mobile viewports.",
    category: "Navigation",
  },
  {
    id: 19,
    name: "Badge",
    description:
      "Compact label for status, count, or category with semantic color variants.",
    category: "Feedback",
  },
  {
    id: 20,
    name: "Banner",
    description:
      "Full-width alert bar for info, success, warning, and error messages.",
    category: "Feedback",
  },
  {
    id: 21,
    name: "Spinner",
    description: "Animated loading indicator with size and color variants.",
    category: "Feedback",
  },
  {
    id: 22,
    name: "ProgressBar",
    description: "Horizontal bar indicating task completion percentage.",
    category: "Feedback",
  },
  {
    id: 23,
    name: "StatusDot",
    description:
      "Small dot indicator for presence, health, or pipeline status.",
    category: "Feedback",
  },
  {
    id: 24,
    name: "Tooltip",
    description:
      "Contextual label that appears on hover with configurable placement.",
    category: "Feedback",
  },
  {
    id: 25,
    name: "Table",
    description:
      "Feature-rich data table with sorting, selection, and column resizing.",
    category: "Data",
  },
  {
    id: 26,
    name: "Avatar",
    description:
      "User profile image with fallback initials and status dot support.",
    category: "Data",
  },
  {
    id: 27,
    name: "Skeleton",
    description:
      "Pulsing placeholder for loading states matching content shapes.",
    category: "Data",
  },
  {
    id: 28,
    name: "HoverCard",
    description: "Rich popover that appears on hover with arbitrary content.",
    category: "Data",
  },
  {
    id: 29,
    name: "PowerSearch",
    description:
      "Command-palette style search with grouped results and keyboard nav.",
    category: "Data",
  },
  {
    id: 30,
    name: "Typeahead",
    description:
      "Autocomplete input with async suggestion loading and selection.",
    category: "Data",
  },
];

const COMPARATORS: Readonly<
  Record<SortOrder, (a: LibraryItem, b: LibraryItem) => number>
> = {
  "A-Z": (a, b) => a.name.localeCompare(b.name),
  "Z-A": (a, b) => b.name.localeCompare(a.name),
  Newest: (a, b) => b.id - a.id,
};

const OpenMenu = Schema.Literals(["filter", "sort"]);
type OpenMenu = typeof OpenMenu.Type;

const LibraryMessage = UiSchema.TaggedEnum({
  ChangedQuery: { value: Schema.String },
  PickedFilter: { filter: Filter },
  FoldedFilters: { hidden: Schema.Array(Schema.String) },
  PickedSort: { order: SortOrder },
  RequestedMenuOpen: { menu: OpenMenu },
  RequestedMenuClose: {},
  PressedClearFilters: {},
});

const SearchInput = Html.ref("LibraryPage.SearchInput", "input");
const focusSearch = HtmlCommand.focus(SearchInput, () => Component.noop);

const className = (...styled: readonly stylex.StyleXStyles[]) =>
  stylex.props(...styled).className ?? "";

const LibraryCard = <M>(h: Html.H<M>, item: LibraryItem) =>
  Card(h, { padding: 0 }).children(
    AspectRatio(
      h,
      { ratio: 16 / 9, fit: "cover" },
      h.img.attrs({ src: ITEM_IMAGE, alt: item.name }),
    ),
    Section(
      h,
      { variant: "transparent", padding: 4 },
      VStack(h, { gap: 1 }).children(
        Heading(h, { level: 3 }).children(item.name),
        Text(h, { type: "body", size: "sm", color: "secondary" }).children(
          item.description,
        ),
      ),
    ),
  );

const LibrarySection = <M>(
  h: Html.H<M>,
  category: Filter,
  items: readonly LibraryItem[],
) =>
  VStack(h, { gap: 6 })
    .key(category)
    .children(
      Heading(h, { level: 2 }).children(category),
      Grid(h, { columns: { minWidth: 320, max: 6 }, gap: 4 }).children(
        items.map((item) => LibraryCard(h, item).key(String(item.id))),
      ),
    );

const visibleItems = (query: string, filter: Filter, order: SortOrder) => {
  const term = query.trim().toLowerCase();
  return ITEMS.filter(
    (item) =>
      (filter === "All" || item.category === filter) &&
      (item.name.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term)),
  ).toSorted(COMPARATORS[order]);
};

const sectionsOf = (items: readonly LibraryItem[]) =>
  Category.literals
    .map((category) => ({
      category,
      items: items.filter((item) => item.category === category),
    }))
    .filter((section) => section.items.length > 0);

export const LibraryPage = Html.component({
  name: "LibraryPage",
  model: Schema.Struct({
    query: Schema.String,
    filter: Filter,
    hiddenFilters: Schema.Array(Schema.String),
    sortOrder: SortOrder,
    openMenu: Schema.NullOr(OpenMenu),
  }),
  message: LibraryMessage,
}).make({
  init: () => ({
    query: "",
    filter: "All" as const,
    hiddenFilters: [],
    sortOrder: "A-Z" as const,
    openMenu: null,
  }),
  update: {
    ChangedQuery: ($, { value }) => $.evolve({ query: value }),
    // A radio row leaves its menu open, so the pick closes it.
    PickedFilter: ($, { filter }) => $.evolve({ filter, openMenu: null }),
    FoldedFilters: ($, { hidden }) => $.evolve({ hiddenFilters: hidden }),
    PickedSort: ($, { order }) => $.evolve({ sortOrder: order }),
    RequestedMenuOpen: ($, { menu }) => $.evolve({ openMenu: menu }),
    RequestedMenuClose: ($) => $.evolve({ openMenu: null }),
    PressedClearFilters: ($) =>
      $.evolve({ query: "", filter: "All" as const }).run(focusSearch),
  },
  view: (h, model) => {
    const items = visibleItems(model.query, model.filter, model.sortOrder);

    const menuEvents = (
      menu: OpenMenu,
      onPick: (value: string) => typeof LibraryMessage.Type | undefined,
    ) => ({
      RequestedOpen: () => LibraryMessage.RequestedMenuOpen({ menu }),
      RequestedClose: () => LibraryMessage.RequestedMenuClose(),
      Picked: ({ value }: { readonly value: string }) => onPick(value),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    });

    const overflowMenu = (hidden: readonly string[]) => {
      const hiddenPick = hidden.includes(model.filter)
        ? model.filter
        : undefined;
      return DropdownMenu(h, {
        key: "filter",
        props: {
          open: model.openMenu === "filter",
          items: hidden.map((value) => ({
            value,
            label: value,
            checked: value === model.filter,
          })),
        },
        items: [
          {
            type: "radio-group",
            label: "Category",
            items: hidden.map((value) => ({ value })),
          },
        ],
        onEmit: menuEvents("filter", (value) => {
          const filter = Filter.literals.find((other) => other === value);
          return filter && LibraryMessage.PickedFilter({ filter });
        }),
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: hiddenPick ?? `+${String(hidden.length)}`,
            variant: hiddenPick === undefined ? "ghost" : "secondary",
            size: "lg",
            endContent: Icon(h, {
              icon: "chevronDown",
              size: "sm",
              color: "inherit",
            }),
            element: trigger({ element: h.button }),
          }).attr(
            "aria-label",
            hiddenPick === undefined
              ? `+${String(hidden.length)} more categories`
              : `${hiddenPick}, more categories`,
          ),
      });
    };

    return Layout(h, {
      header: LayoutHeader(
        h,
        { hasDivider: true, padding: 6 },
        Heading(h, { level: 1 }).children("Library"),
      ),
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VStack(h, { gap: 6 }).children(
          VStack(h, { gap: 4 }).children(
            TextInput(h, {
              label: "Search",
              isLabelHidden: true,
              placeholder: "Search...",
              startIcon: Search,
              size: "lg",
              element: h.input.ref(SearchInput),
              props: { value: model.query },
              onUpdate: ({ value }) => LibraryMessage.ChangedQuery({ value }),
            }),
            HStack(h, { vAlign: "center", gap: 4 }).children(
              h.div.class(className(...stackItem({ size: "fill" }))).children(
                VStack(h, {}).children(
                  FilterGroup(
                    h,
                    {
                      label: "Filter by category",
                      size: "lg",
                      props: { value: [model.filter] },
                      onEmit: {
                        Toggled: ({ value }) =>
                          LibraryMessage.PickedFilter({
                            filter: value[0] ?? "All",
                          }),
                      },
                      renderItems: (toggles) =>
                        OverflowList(
                          h,
                          {
                            gap: 1,
                            behavior: "observeParent",
                            overflowRenderer: overflowMenu,
                            onEmit: {
                              ChangedOverflow: ({ hidden }) =>
                                LibraryMessage.FoldedFilters({ hidden }),
                            },
                          },
                          toggles,
                        ),
                    },
                    Filter.literals.map((value) => ({
                      value,
                      label: value,
                      disabled: model.hiddenFilters.includes(value),
                    })),
                  ),
                ),
              ),
              DropdownMenu(h, {
                key: "sort",
                props: {
                  open: model.openMenu === "sort",
                  items: SortOrder.literals.map((value) => ({
                    value,
                    label: value,
                  })),
                },
                onEmit: menuEvents("sort", (value) => {
                  const order = SortOrder.literals.find(
                    (other) => other === value,
                  );
                  return order && LibraryMessage.PickedSort({ order });
                }),
                renderTrigger: ({ trigger }) =>
                  Button(h, {
                    label: model.sortOrder,
                    size: "lg",
                    endContent: Icon(h, {
                      icon: "chevronDown",
                      size: "sm",
                      color: "inherit",
                    }),
                    element: trigger({ element: h.button }),
                  }),
              }),
            ),
          ),
          items.length === 0
            ? Center(h)
                .key("empty")
                .children(
                  VStack(h, { gap: 2, hAlign: "center" }).children(
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children("No results found."),
                    Button(h, {
                      label: "Clear filters",
                      variant: "ghost",
                      onPress: LibraryMessage.PressedClearFilters(),
                    }),
                  ),
                )
            : VStack(h, { gap: 6 })
                .key("results")
                .children(
                  (model.filter === "All"
                    ? sectionsOf(items)
                    : [{ category: model.filter, items }]
                  ).flatMap((section) => [
                    Divider(h).key(`divider-${section.category}`),
                    LibrarySection(h, section.category, section.items),
                  ]),
                ),
        ),
      ),
    });
  },
});
