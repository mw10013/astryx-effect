import {
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { ComplexSelector } from "astryx-effect/ComplexSelector.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Slider } from "astryx-effect/Slider.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Equal from "effect/Equal";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";
import {
  Search as SearchSvg,
  SlidersHorizontal as SlidersHorizontalSvg,
} from "lucide-static";

import { formatMoney } from "./jobs.ts";
import { chipStyles, textButtonStyles } from "./look.ts";
import {
  FULL_RANGE,
  LIST_FILTERS,
  Message,
  type Model,
  pickedValues,
  PRIORITY_CHOICES,
  QUOTE,
  quoteRange,
  type Range,
  UPCOMING,
} from "./model.ts";

const Search = svg(SearchSvg);
const SlidersHorizontal = svg(SlidersHorizontalSvg);

const COUNT_SPACE = 184;
const FOLDED_BUTTON = 44;

const styles = stylex.create({
  row: {
    rowGap: spacingVars["--spacing-1-5"],
    flexWrap: {
      default: null,
      "@container filter-row (max-width: 355px)": "wrap",
    },
  },
  search: {
    flexShrink: 1,
    minWidth: 120,
    width: { default: 120, ":focus-within": 240 },
    transitionProperty: "width",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  // `OverflowList` measures its parent's content box: this padding keeps room
  // for the count, which the count's negative margin takes back.
  slot: {
    display: "flex",
    alignItems: "center",
    flexGrow: 1,
    flexShrink: 100,
    minWidth: FOLDED_BUTTON + COUNT_SPACE,
    paddingInlineEnd: COUNT_SPACE,
  },
  count: {
    flexShrink: 0,
    marginInlineStart: spacingVars["--spacing-2"],
    marginInlineEnd: -COUNT_SPACE,
  },
  filled: { backgroundColor: colorVars["--color-overlay-pressed"] },
  quote: { width: 300 },
  folded: { display: "flex", flexDirection: "column" },
});

const quoteText = ({ low, high }: Range) => {
  if (low > QUOTE.min && high < QUOTE.max)
    return `Quote ${formatMoney(low)} – ${formatMoney(high)}`;
  if (low > QUOTE.min) return `Quote over ${formatMoney(low)}`;
  return high < QUOTE.max ? `Quote under ${formatMoney(high)}` : undefined;
};

type Place = "bar" | "folded";

const quoteFilter = (h: Html.H<Message>, model: Model, place: Place) => {
  const layer = place === "bar" ? "quote" : "foldedQuote";
  const closed = place === "bar" ? null : "folded";
  const applied = quoteRange(model.filters);
  const text = quoteText(applied);
  const range = model.quoteDraft ?? applied;
  const amount = (value: number) =>
    Text(h, { type: "supporting", color: "secondary" }).children(
      formatMoney(value),
    );
  const rangeOf = (value: number | readonly number[]): Range => {
    const [low = QUOTE.min, high = QUOTE.max] = [value].flat();
    return { low, high };
  };
  return ComplexSelector(h, {
    key: `${place}-quote`,
    label: "Quote filter",
    isLabelHidden: true,
    placeholder: "Quote",
    triggerLabel: text,
    size: "sm",
    contentXstyle: styles.quote,
    controlXstyle: text === undefined ? undefined : styles.filled,
    props: { open: model.layer === layer },
    onEmit: {
      RequestedOpen: () => Message.OpenedLayer({ layer }),
      RequestedClose: () => Message.OpenedLayer({ layer: closed }),
      Settled: () => undefined,
    },
    content: VStack(h, { gap: 4 }).children(
      VStack(h).children(
        Text(h, { type: "label" }).children("Quote range"),
        Text(h, { type: "large", hasTabularNumbers: true }).children(
          `${formatMoney(range.low)} – ${formatMoney(range.high)}`,
        ),
      ),
      VStack(h, { gap: 1 }).children(
        Slider(h, {
          label: "Quote range",
          isLabelHidden: true,
          valueDisplay: "none",
          formatValue: formatMoney,
          width: "100%",
          props: {
            value: [range.low, range.high],
            min: QUOTE.min,
            max: QUOTE.max,
            step: QUOTE.step,
            minStepsBetweenValues: 1,
          },
          onEmit: {
            Moved: ({ value }) => Message.MovedQuote({ range: rangeOf(value) }),
            Committed: ({ value }) =>
              Message.CommittedQuote({ range: rangeOf(value) }),
          },
        }),
        HStack(h, { hAlign: "between" }).children(
          amount(QUOTE.min),
          amount(QUOTE.max),
        ),
      ),
      Divider(h),
      HStack(h, { gap: 2, hAlign: "between" }).children(
        Button(h, {
          label: "Clear",
          variant: "ghost",
          size: "sm",
          props: { disabled: text === undefined, focusableWhenDisabled: true },
          onPress: Message.CommittedQuote({ range: FULL_RANGE }),
        }),
        Button(h, {
          label: "Done",
          variant: "secondary",
          size: "sm",
          onPress: Message.OpenedLayer({ layer: closed }),
        }),
      ),
    ),
  });
};

const filterControls = (h: Html.H<Message>, model: Model, place: Place) => {
  const { filters } = model;
  const isUpcoming = filters.some((filter) => Equal.equals(filter, UPCOMING));
  const priorities = pickedValues(filters, "priority");
  const [priority = null] = priorities;
  return [
    {
      value: "upcoming",
      content: ToggleButton(h, {
        label: "Upcoming",
        size: "sm",
        xstyle: [chipStyles.chrome, !isUpcoming && chipStyles.off],
        props: { pressed: isUpcoming },
        onToggle: ({ pressed }) =>
          Message.FilteredField({
            field: UPCOMING.field,
            filter: pressed ? UPCOMING : null,
          }),
      }),
    },
    ...LIST_FILTERS.map(({ key, label, choices }) => {
      const picked = pickedValues(filters, key);
      return {
        value: key,
        content: MultiSelector(h, {
          key: `${place}-${key}`,
          label: `${label} filter`,
          isLabelHidden: true,
          placeholder: label,
          size: "sm",
          hasClear: true,
          triggerDisplay: "labels",
          formatValue: ([first, ...rest]) =>
            first === undefined
              ? label
              : rest.length === 0
                ? first.label
                : `${first.label}, +${String(rest.length)}`,
          options: choices,
          controlXstyle: picked.length === 0 ? undefined : styles.filled,
          props: { value: picked },
          onEmit: {
            Picked: ({ value }) => {
              const values = [value ?? []].flat();
              return Message.FilteredField({
                field: key,
                filter:
                  values.length === 0
                    ? null
                    : {
                        field: key,
                        operator: "is_any_of",
                        value: { type: "enum_list", value: values },
                      },
              });
            },
            RequestedInputValue: () => undefined,
          },
        }),
      };
    }),
    {
      value: "priority",
      content: Selector(h, {
        key: `${place}-priority`,
        label: "Priority filter",
        isLabelHidden: true,
        size: "sm",
        hasClear: true,
        renderValue: ({ label, value }) =>
          `Priority is ${label ?? value}${priorities.length > 1 ? `, +${String(priorities.length - 1)}` : ""}`,
        controlXstyle: priority === null ? undefined : styles.filled,
        props: {
          value: priority,
          placeholder: "Priority",
          items: PRIORITY_CHOICES,
        },
        onEmit: {
          Picked: ({ value }) =>
            Message.FilteredField({
              field: "priority",
              filter:
                typeof value === "string"
                  ? {
                      field: "priority",
                      operator: "is",
                      value: { type: "enum", value },
                    }
                  : null,
            }),
        },
      }),
    },
    { value: "quote", content: quoteFilter(h, model, place) },
  ];
};

/** Upcoming, the lists, priority and quote. */
export const FILTER_COUNT = LIST_FILTERS.length + 3;

const foldedLabel = (count: number) =>
  `${String(count)} more ${count === 1 ? "filter" : "filters"}`;

const isFoldedOpen = ({ layer }: Model) =>
  layer === "folded" || layer === "foldedQuote";

const foldedList = (
  h: Html.H<Message>,
  model: Model,
  values: readonly string[],
) =>
  VStack(h, { gap: 2 }).children(
    filterControls(h, model, "folded")
      .filter(({ value }) => values.includes(value))
      .map(({ value, content }) =>
        h.div
          .key(value)
          .class(stylex.props(styles.folded).className ?? "")
          .children(content),
      ),
  );

const foldedButton = (
  h: Html.H<Message>,
  model: Model,
  values: readonly string[],
): View.Input<Message> => {
  const label = foldedLabel(values.length);
  const look = {
    label: `+${String(values.length)}`,
    variant: "ghost",
    size: "sm",
    xstyle: [chipStyles.chrome, chipStyles.off],
  } as const;
  if (model.isCompact)
    return Button(h, {
      ...look,
      onPress: Message.OpenedLayer({ layer: "folded" }),
    }).attrs({
      "aria-label": label,
      "aria-haspopup": "dialog",
      "aria-expanded": isFoldedOpen(model) ? "true" : "false",
    });
  return Popover(h, {
    key: "folded",
    label,
    width: 280,
    props: { open: isFoldedOpen(model), side: "bottom", align: "end" },
    onEmit: {
      RequestedOpen: () => Message.OpenedLayer({ layer: "folded" }),
      RequestedClose: () => Message.OpenedLayer({ layer: null }),
      Settled: ({ open }) => (open ? undefined : Message.SettledFolded()),
    },
    view: ({ trigger }) =>
      Button(h, {
        ...look,
        element: trigger({ element: h.button }),
      }).attr("aria-label", label),
    content: foldedList(h, model, values),
  });
};

export const foldedFiltersSheet = (h: Html.H<Message>, model: Model) =>
  BottomSheet(
    h,
    {
      key: "folded-sheet",
      label: foldedLabel(model.foldedFilters.length),
      height: "hug",
      props: { open: model.isCompact && isFoldedOpen(model) },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.OpenedLayer({ layer: null }),
        Settled: ({ open }) => (open ? undefined : Message.SettledFolded()),
        Snapped: () => undefined,
      },
    },
    () => foldedList(h, model, model.foldedFilters),
  );

/** Drawn in another place in each bar, so the focus follows it. */
export const SearchToggle = Html.ref("TableFilter.searchToggle", "button");

export const advancedSearchToggle = (h: Html.H<Message>, isOn: boolean) => {
  const label = "Advanced search";
  return Tooltip(h, {
    key: "advanced-search",
    content: isOn ? "Switch to filter tokens" : label,
    view: ({ trigger }) =>
      ToggleButton(h, {
        label,
        size: "sm",
        isIconOnly: true,
        icon: Icon(h, { icon: SlidersHorizontal, size: "sm" }),
        tooltip: trigger,
        props: { pressed: isOn },
        onToggle: ({ pressed }) => Message.ToggledSearch({ isOn: pressed }),
        element: h.button.ref(SearchToggle),
      }),
  });
};

export const SearchInput = Html.ref("TableFilter.search", "input");

export const filterBar = (
  h: Html.H<Message>,
  model: Model,
  resultCount: number,
) =>
  HStack(h, {
    gap: 2,
    vAlign: "center",
    minHeight: 32,
    xstyle: styles.row,
  }).children(
    h.div.class(stylex.props(styles.search).className ?? "").children(
      TextInput(h, {
        key: "search",
        label: "Search jobs",
        isLabelHidden: true,
        placeholder: "Job name",
        size: "sm",
        width: "100%",
        startIcon: Search,
        element: h.input.ref(SearchInput),
        props: { value: model.query },
        onUpdate: ({ value }) => Message.Searched({ query: value }),
      }),
    ),
    h.div.class(stylex.props(styles.slot).className ?? "").children(
      OverflowList(
        h,
        {
          key: "filters",
          behavior: "observeParent",
          gap: 2,
          minVisibleItems: model.isCompact ? 0 : 1,
          maxVisibleItems: model.barLimit,
          overflowRenderer: (values) => foldedButton(h, model, values),
          onEmit: ({ hidden }) => Message.FoldedFilters({ values: hidden }),
        },
        filterControls(h, model, "bar"),
      ),
      HStack(h, { gap: 2, vAlign: "center", xstyle: styles.count }).children(
        advancedSearchToggle(h, false),
        Text(h, { type: "supporting", color: "secondary" })
          .attr("role", "status")
          .children(
            `${String(resultCount)} ${resultCount === 1 ? "result" : "results"}`,
          ),
        (model.filters.length > 0 || model.query !== "") && [
          Text(h, { type: "supporting", color: "secondary" })
            .attr("aria-hidden", "true")
            .key("dot")
            .children("•"),
          Button(h, {
            label: "Clear all",
            variant: "ghost",
            size: "sm",
            xstyle: [textButtonStyles.root, textButtonStyles.supporting],
            onPress: Message.PressedClearAll(),
          }).key("clear"),
        ],
      ),
    ),
  );
