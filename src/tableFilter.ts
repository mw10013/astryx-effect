// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s column filters, after Astryx 0.7.35
 * `Table/plugins/filtering/useTableFiltering.tsx`: the heading's control, and
 * the rows a set of filters keeps.
 */

import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import { elementOf, withStyleX } from "./internal.ts";
import { NumberInput } from "./NumberInput.ts";
import { Popover } from "./Popover.ts";
import { Selector } from "./Selector.ts";
import { fieldOf, type TableColumn } from "./tableColumns.ts";
import { filterStyles, headerControlStyles } from "./tableStyles.ts";
import { TextInput } from "./TextInput.ts";

/**
 * Astryx's `TableFilterValue` for the filters this port draws: a text or an
 * enum filter's string, a number filter's number.
 */
export const TableFilterValue = Schema.Union([Schema.String, Schema.Number]);
export type TableFilterValue = typeof TableFilterValue.Type;

/**
 * Astryx's `TableFilterState`: each filtered column's value by its key. A
 * column with no entry is not filtered.
 */
export type TableFilterState = Readonly<Record<string, TableFilterValue>>;

/** An option of an `enum` filter. */
export const TableFilterOption = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
});
export type TableFilterOption = typeof TableFilterOption.Type;

/**
 * A column's filter: the operator value a PowerSearch field gives Astryx's
 * `filter`, with its field's default operator. `string` matches text that
 * contains the value, ignoring case; `integer` and `float` match an equal
 * number; `enum` matches one of `values`.
 */
export const TableColumnFilter = Schema.Union([
  Schema.Struct({ type: Schema.Literal("string") }),
  Schema.Struct({
    type: Schema.Literals(["integer", "float"]),
    minValue: Schema.optional(Schema.Number),
    maxValue: Schema.optional(Schema.Number),
  }),
  Schema.Struct({
    type: Schema.Literal("enum"),
    values: Schema.Array(TableFilterOption),
  }),
]);
export type TableColumnFilter = typeof TableColumnFilter.Type;

/** The table's column filters, Astryx's `useTableFiltering` config. */
export interface TableFiltering<M> {
  /** The current filters, which the filter controls show. */
  readonly filters: TableFilterState;
  /**
   * The message a filter control's change sends, from the column's key and
   * its new value, `null` to clear it.
   */
  readonly onFilterChange: (
    columnKey: string,
    value: TableFilterValue | null,
  ) => M;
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

/** PowerSearch's `matchesFilter` for a filter's default operator. */
const matchesFilter = (
  field: unknown,
  filter: TableColumnFilter,
  value: TableFilterValue,
): boolean =>
  filter.type === "string"
    ? typeof field === "string" &&
      field.toLowerCase().includes(String(value).toLowerCase())
    : field === value;

/** Whether `value` is the kind `filter` takes, as `toSearchFilters` checks. */
const fitsFilter = (
  filter: TableColumnFilter,
  value: TableFilterValue,
): boolean =>
  filter.type === "integer" || filter.type === "float"
    ? typeof value === "number"
    : typeof value === "string";

/**
 * The rows of `data` every filter in `filters` matches, as
 * `toSearchFilters` and `applyFilters` give them: a column's filter reads
 * the field at its `key`, and a value of the wrong kind is ignored.
 */
export const filterTableData = <T extends object, M, R = never>(
  data: readonly T[],
  filters: TableFilterState,
  columns: readonly TableColumn<T, M, R>[],
): readonly T[] => {
  const active = columns.flatMap((column) => {
    const value = filters[column.key];
    return column.filter === undefined ||
      value === undefined ||
      !fitsFilter(column.filter, value)
      ? []
      : [{ key: column.key, filter: column.filter, value }];
  });
  return active.length === 0
    ? data
    : data.filter((item) =>
        active.every(({ key, filter, value }) =>
          matchesFilter(fieldOf(item, key), filter, value),
        ),
      );
};

const TableFilterMessage = UiSchema.TaggedEnum({
  RequestedOpenFilter: {},
  RequestedCloseFilter: {},
  DraftedFilter: { value: Schema.NullOr(TableFilterValue) },
  AppliedFilter: {},
  ResetFilter: {},
});

const TableFilterEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(TableFilterValue) },
});

/**
 * Astryx's `PopoverFilterTrigger`: the funnel that opens a popover with the
 * column's control, Reset and Apply. The control edits a draft, seeded from
 * the column's value as the popover opens; Apply sends the draft and Reset
 * clears the filter, each closing the popover.
 */
export const FilterPopover = Html.component({
  name: "AstryxTableFilter",
  props: Schema.Struct({
    header: Schema.String,
    filter: TableColumnFilter,
    value: Schema.optional(TableFilterValue),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    draft: Schema.NullOr(TableFilterValue),
  }),
  message: TableFilterMessage,
  events: TableFilterEvents,
  restore: false,
}).make({
  init: () => ({ open: false, draft: null }),
  update: {
    RequestedOpenFilter: ($) =>
      $.set({ open: true, draft: $.props.value ?? null }),
    RequestedCloseFilter: ($) => $.evolve({ open: false }),
    DraftedFilter: ($, { value }) => $.evolve({ draft: () => value }),
    AppliedFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: $.model.draft }),
      ),
    ResetFilter: ($) =>
      $.evolve({ open: false }).emit(
        TableFilterEvents.Changed({ value: null }),
      ),
  },
  view: (h, model) => {
    const { header, filter, value } = h.props;
    const label = `Filter ${header}`;
    const draft = model.draft;
    const drafted = (next: TableFilterValue | null) =>
      TableFilterMessage.DraftedFilter({ value: next });
    const control =
      filter.type === "string"
        ? TextInput(h, {
            label,
            isLabelHidden: true,
            placeholder: label,
            props: { value: typeof draft === "string" ? draft : "" },
            onUpdate: ({ value: text }) => drafted(text === "" ? null : text),
          })
        : filter.type === "enum"
          ? Selector(h, {
              label,
              isLabelHidden: true,
              props: {
                items: filter.values,
                value: typeof draft === "string" ? draft : null,
                placeholder: "All",
              },
              onEmit: {
                Picked: ({ value: picked }) =>
                  drafted(typeof picked === "string" ? picked : null),
              },
            })
          : NumberInput(h, {
              label,
              isLabelHidden: true,
              placeholder: label,
              props: {
                value: typeof draft === "number" ? draft : null,
                min: filter.minValue,
                max: filter.maxValue,
                step: filter.type === "integer" ? 1 : undefined,
              },
              onEmit: {
                Updated: ({ value: number }) => drafted(number),
                Committed: () => undefined,
              },
            });
    return withStyleX(elementOf(h, "div"), filterStyles.afterPopover).children(
      Popover(h, {
        label,
        props: { open: model.open },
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
