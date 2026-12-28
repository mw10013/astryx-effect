// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s column filters, after Astryx 0.7.35
 * `Table/plugins/filtering/useTableFiltering.tsx`: the heading's control, and
 * the rows a set of filters keeps.
 */

import { proportional } from "@astryxdesign/core/Table/utils";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as Mount from "effect/ui/Mount";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Autocomplete } from "./Autocomplete.ts";
import { Button } from "./Button.ts";
import { DateInput } from "./DateInput.ts";
import { TrackFocus } from "./focusMounts.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import { elementOf, withStyleX } from "./internal.ts";
import { MultiSelector } from "./MultiSelector.ts";
import { NumberInput } from "./NumberInput.ts";
import { Popover } from "./Popover.ts";
import {
  applyFilters,
  defaultOperatorOf,
  type FilterValue,
  findField,
  findOperator,
  isTimeAllowed,
  type OperatorValue,
  type PowerSearchConfig,
  type PowerSearchFilter,
} from "./powerSearchConfig.ts";
import { searchItems } from "./powerSearchSuggestions.ts";
import { Selector } from "./Selector.ts";
import { fieldOf, type TableColumn } from "./tableColumns.ts";
import { filterStyles, headerControlStyles } from "./tableStyles.ts";
import { TextInput } from "./TextInput.ts";
import { TimeInput } from "./TimeInput.ts";
import { Tokenizer } from "./Tokenizer.ts";

/**
 * Astryx's `TableFilterValue`: a string for a text, an option, a time
 * (`HH:MM`) or a date (`YYYY-MM-DD`), a number, or the picks of a list.
 */
export const TableFilterValue = Schema.Union([
  Schema.String,
  Schema.Number,
  Schema.Array(Schema.String),
]);
export type TableFilterValue = typeof TableFilterValue.Type;

/**
 * Astryx's `TableFilterState`: each filtered column's value by its key. A
 * column with no entry is not filtered.
 */
export type TableFilterState = Readonly<Record<string, TableFilterValue>>;

export const TableFilterOption = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
});
export type TableFilterOption = typeof TableFilterOption.Type;

const TableFilterItem = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
});

const TableFilterKind = Schema.Union([
  Schema.Struct({ type: Schema.Literal("date_absolute") }),
  Schema.Struct({
    type: Schema.Literal("time"),
    minValue: Schema.optional(Schema.String),
    maxValue: Schema.optional(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literals(["integer", "float"]),
    minValue: Schema.optional(Schema.Number),
    maxValue: Schema.optional(Schema.Number),
    units: Schema.optional(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literals(["enum", "enum_list"]),
    values: Schema.Array(TableFilterOption),
  }),
  Schema.Struct({
    type: Schema.Literals(["string", "string_list", "entity_list"]),
    searchSource: Schema.optional(
      Schema.Struct({
        items: Schema.Array(TableFilterItem),
        filter: Schema.optional(Schema.Literals(["contains", "none"])),
      }),
    ),
  }),
]);
type TableFilterKind = typeof TableFilterKind.Type;

/**
 * Astryx's `TableFilterFieldRef`: a field of the table's
 * `filtering.searchConfig`, and one of its operators, its default by default.
 */
export const TableFilterFieldRef = Schema.Struct({
  field: Schema.String,
  operator: Schema.optional(Schema.String),
});
export type TableFilterFieldRef = typeof TableFilterFieldRef.Type;

/**
 * A column's filter. A field of the table's `filtering.searchConfig`, by its
 * key or with an operator, as Astryx's. Or without a config, an operator's
 * value, which reads the field at the column's `key`:
 *
 * - `string` matches text that contains the value, ignoring case;
 * - `integer` and `float` match an equal number;
 * - `enum` matches one of `values`;
 * - `enum_list` and `string_list` match a text, or a list with a text, that is
 *   one of the picks;
 * - `date_absolute` matches a later date;
 * - `time` and `entity_list` match every row, as Astryx's `applyFilters` does:
 *   the app applies those itself.
 *
 * Three things here are additions, which Astryx's table filters ignore. A
 * `string`'s `searchSource` suggests its items, and any text is still taken. A
 * number shows its `units`. A time outside `minValue` and `maxValue` is marked
 * and not sent, and an inline one gives way to the applied time as focus
 * leaves it. An operator's `isArbitraryStringAllowed`, `isDateOnly` and `renderItem` are not
 * read, as in Astryx.
 */
export const TableColumnFilter = Schema.Union([
  Schema.String,
  TableFilterFieldRef,
  TableFilterKind,
]);
export type TableColumnFilter = typeof TableColumnFilter.Type;

/**
 * Where a filter's control is: in a popover the heading's funnel opens, or
 * below the heading, which `inline-compact` gives less room in a column
 * without one.
 */
export type TableFilterVariant = "popover" | "inline" | "inline-compact";

/** The table's column filters, Astryx's `useTableFiltering` config. */
export interface TableFiltering<M> {
  /** The current filters, which the filter controls show. */
  readonly filters: TableFilterState;
  /**
   * The message a filter control's change sends, from the column's key and
   * its new value, `null` to clear it. A `popover` sends it on Apply and
   * Reset, an inline control on each change.
   */
  readonly onFilterChange: (
    columnKey: string,
    value: TableFilterValue | null,
  ) => M;
  /** `popover` by default. */
  readonly variant?: TableFilterVariant | undefined;
  /** The fields a column's `filter` names, such as a `PowerSearch`'s. */
  readonly searchConfig?: PowerSearchConfig | undefined;
}

/**
 * `useTableFilterState`'s `onFilterChange`: `filters` with `columnKey` set to
 * `value`, or without it when `value` is `null`.
 */
export const setTableFilter = (
  filters: TableFilterState,
  columnKey: string,
  value: TableFilterValue | null,
): TableFilterState => {
  if (value !== null) return { ...filters, [columnKey]: value };
  const { [columnKey]: _cleared, ...rest } = filters;
  return rest;
};

/** The operators `createPowerSearchConfig` gives each kind's field first. */
const DEFAULT_OPERATORS: Readonly<Record<TableFilterKind["type"], string>> = {
  string: "contains",
  integer: "equals",
  float: "equals",
  enum: "is",
  enum_list: "is_any_of",
  string_list: "is_any_of",
  entity_list: "is_any_of",
  date_absolute: "after",
  time: "is",
};

interface ResolvedFilter {
  readonly field: string;
  readonly operator: string;
  readonly value: OperatorValue;
}

const resolveFilter = (
  columnKey: string,
  filter: TableColumnFilter | undefined,
  searchConfig: PowerSearchConfig | undefined,
): ResolvedFilter | undefined => {
  if (filter === undefined) return undefined;
  if (typeof filter === "object" && "type" in filter)
    return {
      field: columnKey,
      operator: DEFAULT_OPERATORS[filter.type],
      value: filter,
    };
  if (searchConfig === undefined) return undefined;
  const ref: TableFilterFieldRef =
    typeof filter === "string" ? { field: filter } : filter;
  const field = findField(searchConfig, ref.field);
  const operator =
    ref.operator === undefined
      ? defaultOperatorOf(field)
      : findOperator(field, ref.operator);
  return (
    operator && {
      field: ref.field,
      operator: operator.key,
      value: operator.value,
    }
  );
};

/** `value` as `type` compares it, or `undefined` when it is another kind. */
const toFilterValue = (
  type: OperatorValue["type"],
  value: TableFilterValue,
): FilterValue | undefined => {
  if (typeof value === "number")
    return type === "integer" || type === "float" ? { type, value } : undefined;
  if (typeof value !== "string") {
    if (type === "enum_list" || type === "string_list") return { type, value };
    return type === "entity_list"
      ? { type, value: value.map((id) => ({ id, label: id })) }
      : undefined;
  }
  if (type === "string" || type === "enum" || type === "time")
    return { type, value };
  return type === "date_absolute"
    ? Option.getOrUndefined(
        Option.map(DateTime.make(value), (date) => ({
          type,
          unixSeconds: Math.floor(DateTime.toEpochMillis(date) / 1000),
        })),
      )
    : undefined;
};

/**
 * Astryx's `toSearchFilters`: the table's filters as a `PowerSearch`'s, for
 * `applyFilters` or a server. A value of the wrong kind is left out.
 */
export const toSearchFilters = (
  filters: TableFilterState,
  columns: readonly {
    readonly key: string;
    readonly filter?: TableColumnFilter | undefined;
  }[],
  searchConfig?: PowerSearchConfig,
): readonly PowerSearchFilter[] =>
  columns.flatMap(({ key, filter }) => {
    const value = filters[key];
    const resolved = resolveFilter(key, filter, searchConfig);
    if (value === undefined || resolved === undefined) return [];
    const { field, operator } = resolved;
    const compared = toFilterValue(resolved.value.type, value);
    return compared === undefined ? [] : [{ field, operator, value: compared }];
  });

/**
 * The rows of `data` every filter in `filters` matches, as
 * `toSearchFilters` and `applyFilters` give them.
 */
export const filterTableData = <T extends object, M, R = never>(
  data: readonly T[],
  filters: TableFilterState,
  columns: readonly TableColumn<T, M, R>[],
  searchConfig?: PowerSearchConfig,
): readonly T[] =>
  applyFilters(toSearchFilters(filters, columns, searchConfig), data);

const isDrawn = (
  value: OperatorValue,
): value is Extract<OperatorValue, Pick<TableFilterKind, "type">> =>
  Object.hasOwn(DEFAULT_OPERATORS, value.type);

const isRefused = (
  filter: TableFilterKind,
  value: TableFilterValue | null,
): boolean => typeof value === "string" && !isTimeAllowed(filter, value);

const TableFilterMessage = UiSchema.TaggedEnum({
  RequestedOpenFilter: {},
  RequestedCloseFilter: {},
  EditedFilter: { value: Schema.NullOr(TableFilterValue) },
  TypedQuery: { query: Schema.String },
  AppliedFilter: {},
  ResetFilter: {},
  MovedFocus: { isFocused: Schema.Boolean },
  ReadClock: { now: Schema.DateTimeUtc },
});
type TableFilterMessage = typeof TableFilterMessage.Type;

const TableFilterEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(TableFilterValue) },
});

const placeholder = <M>(h: Html.H<M>, isCompact = false) =>
  withStyleX(
    elementOf(h, "div"),
    isCompact ? filterStyles.placeholderCompact : filterStyles.placeholder,
  ).attr("aria-hidden", "true");

const toText = ({ label }: typeof TableFilterItem.Type) => ({
  value: label,
  label,
});

const filterControl = (
  h: Html.H<TableFilterMessage>,
  {
    filter,
    label,
    value,
    query,
    today,
    isInline,
  }: {
    readonly filter: TableFilterKind;
    readonly label: string;
    readonly value: TableFilterValue | null;
    readonly query: string;
    readonly today: DateTime.Utc | null;
    readonly isInline: boolean;
  },
): View.Input<TableFilterMessage> => {
  const edited = (next: TableFilterValue | null) =>
    TableFilterMessage.EditedFilter({ value: next });
  const look = {
    label,
    isLabelHidden: true,
    size: isInline ? "sm" : "md",
  } as const;
  const text = typeof value === "string" ? value : null;
  const picks = typeof value === "object" && value !== null ? value : [];
  const picked = (next: readonly string[]) =>
    edited(next.length === 0 ? null : next);
  switch (filter.type) {
    case "string": {
      const { searchSource } = filter;
      if (searchSource !== undefined)
        return Autocomplete(h, {
          ...look,
          hasClear: isInline,
          placeholder: label,
          props: {
            value: text ?? "",
            items: searchSource.items.map(toText),
            filteredItems: searchItems(searchSource, text ?? "").map(toText),
          },
          onEmit: ({ value: next }) => edited(next === "" ? null : next),
        });
      return TextInput(h, {
        ...look,
        hasClear: isInline,
        placeholder: label,
        props: { value: text ?? "" },
        onUpdate: ({ value: next }) => edited(next === "" ? null : next),
      });
    }
    case "integer":
    case "float": {
      return NumberInput(h, {
        ...look,
        hasClear: isInline,
        placeholder: label,
        units: filter.units,
        props: {
          value: typeof value === "number" ? value : null,
          min: filter.minValue,
          max: filter.maxValue,
          step: filter.type === "integer" ? 1 : undefined,
        },
        onEmit: {
          Updated: ({ value: next }) => edited(next),
          Committed: () => undefined,
        },
      });
    }
    case "enum": {
      return Selector(h, {
        ...look,
        hasClear: isInline,
        props: { items: filter.values, value: text, placeholder: "All" },
        onEmit: {
          Picked: ({ value: next }) =>
            edited(typeof next === "string" ? next : null),
        },
      });
    }
    case "enum_list": {
      return MultiSelector(h, {
        ...look,
        hasClear: isInline,
        placeholder: "All",
        options: filter.values,
        props: { value: picks },
        onEmit: {
          Picked: ({ value: next }) =>
            Array.isArray(next) ? picked(next) : undefined,
          RequestedInputValue: () => undefined,
        },
      });
    }
    case "date_absolute": {
      if (today === null) return placeholder(h);
      return DateInput(h, {
        ...look,
        hasClear: isInline,
        props: {
          today,
          value: text === null ? null : Option.getOrNull(DateTime.make(text)),
        },
        onEmit: {
          Picked: ({ date }) =>
            edited(date === null ? null : DateTime.formatIsoDateUtc(date)),
        },
      });
    }
    case "time": {
      return TimeInput(h, {
        ...look,
        hasClear: isInline,
        props: {
          value: Schema.is(KitTimeField.TimeOfDay)(text) ? text : null,
          invalid: isRefused(filter, value),
        },
        error: "Enter a time in the allowed range",
        onEmit: { Committed: ({ time }) => edited(time) },
      });
    }
    case "string_list":
    case "entity_list": {
      const { searchSource } = filter;
      const typed = query.trim();
      const toRow = ({ id, label: name }: typeof TableFilterItem.Type) => ({
        value: id,
        label: name,
      });
      const known = new Map(
        searchSource?.items.map((item) => [item.id, item.label]),
      );
      return Tokenizer(h, {
        ...look,
        hasClear: isInline,
        props: {
          value: picks,
          items: [
            ...picks.map((id) => ({ value: id, label: known.get(id) ?? id })),
            ...(searchSource?.items ?? [])
              .filter(({ id }) => !picks.includes(id))
              .map(toRow),
          ],
          filteredItems:
            searchSource === undefined
              ? typed === "" || picks.includes(typed)
                ? []
                : [{ value: typed, label: typed }]
              : searchItems(searchSource, query).map(toRow),
          placeholder: picks.length === 0 ? "Search…" : undefined,
          openOnInputClick: searchSource !== undefined,
        },
        onEmit: {
          Picked: ({ value: next }) =>
            Array.isArray(next) ? picked(next) : undefined,
          RequestedInputValue: ({ inputValue }) =>
            TableFilterMessage.TypedQuery({ query: inputValue }),
        },
      });
    }
  }
};

/** Astryx's `FilterControl`, and `PopoverFilterTrigger` around it. */
const TableFilterControl = Html.component({
  name: "AstryxTableFilter",
  props: Schema.Struct({
    header: Schema.String,
    filter: TableFilterKind,
    value: Schema.optional(TableFilterValue),
    isInline: Schema.Boolean,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    /** The popover's edit. */
    draft: Schema.NullOr(TableFilterValue),
    /** An inline time out of range, shown while `applied` is and focus stays. */
    refused: Schema.NullOr(
      Schema.Struct({
        value: TableFilterValue,
        applied: Schema.optional(TableFilterValue),
      }),
    ),
    isFocused: Schema.Boolean,
    query: Schema.String,
    /** Read for a date's calendar alone. */
    today: Schema.NullOr(Schema.DateTimeUtc),
  }),
  message: TableFilterMessage,
  events: TableFilterEvents,
  restore: false,
}).make({
  init: () => ({
    open: false,
    draft: null,
    refused: null,
    isFocused: false,
    query: "",
    today: null,
  }),
  update: {
    RequestedOpenFilter: ($) =>
      $.set({
        ...$.model,
        open: true,
        draft: $.props.value ?? null,
        query: "",
      }),
    RequestedCloseFilter: ($) => $.evolve({ open: false }),
    EditedFilter: ($, { value }) => {
      if (!$.props.isInline) return $.evolve({ draft: () => value });
      if (value === null || !isRefused($.props.filter, value))
        return $.evolve({ refused: () => null }).emit(
          TableFilterEvents.Changed({ value }),
        );
      const refused = $.model.isFocused
        ? { value, applied: $.props.value }
        : null;
      return $.evolve({ refused: () => refused });
    },
    MovedFocus: ($, { isFocused }) =>
      $.set({
        ...$.model,
        isFocused,
        refused: isFocused ? $.model.refused : null,
      }),
    TypedQuery: ($, { query }) => $.evolve({ query }),
    AppliedFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: $.model.draft }),
      ),
    ResetFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: null }),
      ),
    ReadClock: ($, { now }) => $.evolve({ today: () => now }),
  },
  subscriptions: ({ model, props }) =>
    props.filter.type === "date_absolute" && model.today === null
      ? [
          Subscription.make(
            "clock",
            Stream.fromEffect(
              Effect.map(DateTime.now, (now) =>
                TableFilterMessage.ReadClock({ now }),
              ),
            ),
          ),
        ]
      : [],
  view: (h, { open, draft, refused, query, today }) => {
    const { header, filter, value, isInline } = h.props;
    const label = `Filter ${header}`;
    const shown =
      refused !== null && refused.applied === value ? refused.value : value;
    const control = filterControl(h, {
      filter,
      label,
      value: isInline ? (shown ?? null) : draft,
      query,
      today,
      isInline,
    });
    if (isInline)
      return withStyleX(elementOf(h, "div"), filterStyles.afterInline)
        .attr("data-table-filter", "")
        .onMount(
          TrackFocus().pipe(
            Mount.map((isFocused) =>
              TableFilterMessage.MovedFocus({ isFocused }),
            ),
          ),
        )
        .children(control);
    return withStyleX(elementOf(h, "div"), filterStyles.afterPopover).children(
      Popover(h, {
        label,
        props: { open },
        onEmit: {
          RequestedOpen: () => TableFilterMessage.RequestedOpenFilter(),
          RequestedClose: () => TableFilterMessage.RequestedCloseFilter(),
          Settled: () => undefined,
        },
        content: withStyleX(
          elementOf(h, "div"),
          filterStyles.popoverContent,
        ).children(
          control,
          withStyleX(elementOf(h, "div"), filterStyles.popoverActions).children(
            Button(h, {
              label: "Reset",
              variant: "ghost",
              size: "sm",
              onPress: TableFilterMessage.ResetFilter(),
            }),
            withStyleX(elementOf(h, "div"), filterStyles.popoverActionsSpacer),
            Button(h, {
              label: "Apply",
              variant: "primary",
              size: "sm",
              props: { disabled: isRefused(filter, draft) },
              onPress: TableFilterMessage.AppliedFilter(),
            }),
          ),
        ),
        view: (popover) =>
          IconButton(h, {
            label,
            variant: "ghost",
            size: "sm",
            icon: Icon(h, {
              icon: "funnel",
              color: value === undefined ? "secondary" : "accent",
              size: "sm",
            }),
            xstyle: [
              headerControlStyles.tiny,
              value === undefined && filterStyles.triggerInactive,
            ],
            element: popover.trigger({ element: elementOf(h, "button") }),
          }),
      }),
    );
  },
});

/** Astryx's `transformColumns`: an inline control needs a column's floor. */
export const filteredColumns = <T, M, R>(
  columns: readonly TableColumn<T, M, R>[],
  { variant = "popover" }: Pick<TableFiltering<M>, "variant">,
): readonly TableColumn<T, M, R>[] =>
  variant === "popover"
    ? columns
    : columns.map((column) =>
        column.filter === undefined || column.width !== undefined
          ? column
          : { ...column, width: proportional(1) },
      );

/**
 * Astryx's `transformHeaderCell`: a heading's filter, `after` its label or
 * `below` it.
 */
export const headingFilter = <T, M, R>(
  h: Html.H<M>,
  {
    filters,
    onFilterChange,
    variant = "popover",
    searchConfig,
  }: TableFiltering<M>,
  column: Pick<TableColumn<T, M, R>, "key" | "header" | "filter">,
  key: string,
): {
  readonly after?: View.Input<M>;
  readonly below?: View.Input<M>;
} => {
  const isInline = variant !== "popover";
  const filter = resolveFilter(column.key, column.filter, searchConfig)?.value;
  const control =
    filter !== undefined && isDrawn(filter)
      ? TableFilterControl(h, {
          key,
          props: {
            header:
              typeof column.header === "string" ? column.header : column.key,
            filter,
            value: filters[column.key],
            isInline,
          },
          onEmit: {
            Changed: ({ value }) => onFilterChange(column.key, value),
          },
        })
      : undefined;
  if (!isInline) return { after: control };
  return {
    below:
      control ??
      withStyleX(elementOf(h, "div"), filterStyles.afterInline).children(
        placeholder(h, variant === "inline-compact"),
      ),
  };
};

/**
 * The nested `data` that `keeps` keeps, with the ancestors of each row kept,
 * so a match deep in a tree still shows where it is.
 */
export const filterTableTree = <T extends object>(
  data: readonly T[],
  keeps: (item: T) => boolean,
  childrenKey = "children",
): readonly T[] =>
  data.flatMap((item) => {
    const children = fieldOf(item, childrenKey);
    if (!Array.isArray(children)) return keeps(item) ? [item] : [];
    const kept = filterTableTree(children as T[], keeps, childrenKey);
    return kept.length > 0 || keeps(item)
      ? [{ ...item, [childrenKey]: kept }]
      : [];
  });
