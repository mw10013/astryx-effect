// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * `PowerSearch`'s data, after Astryx 0.7.35 `PowerSearch/types.ts` and
 * `PowerSearch/usePowerSearchConfig.ts`: the config that names its fields and
 * operators, the filters it edits, and the rows a set of filters keeps.
 */

import * as DateTime from "effect/DateTime";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { Glyph } from "./glyph.ts";
import type { IconName } from "./icons.ts";

export const DateTimeRangePart = Schema.Union([
  Schema.Struct({ type: Schema.Literal("NOW") }),
  Schema.Struct({
    type: Schema.Literal("ABSOLUTE"),
    unixSeconds: Schema.Number,
  }),
  Schema.Struct({
    type: Schema.Literal("RELATIVE"),
    backValue: Schema.Number,
    unit: Schema.Literals([
      "second",
      "minute",
      "hour",
      "day",
      "week",
      "month",
      "year",
    ]),
    anchorKey: Schema.optional(Schema.String),
  }),
]);
export type DateTimeRangePart = typeof DateTimeRangePart.Type;

export const DateTimeRange = Schema.Struct({
  start: DateTimeRangePart,
  end: DateTimeRangePart,
});
export type DateTimeRange = typeof DateTimeRange.Type;

export const PowerSearchEntity = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  photo: Schema.optional(Schema.String),
});
export type PowerSearchEntity = typeof PowerSearchEntity.Type;

const FlatFilterValue = Schema.Union([
  Schema.Struct({ type: Schema.Literal("empty") }),
  Schema.Struct({ type: Schema.Literal("string"), value: Schema.String }),
  Schema.Struct({
    type: Schema.Literal("string_list"),
    value: Schema.Array(Schema.String),
  }),
  Schema.Struct({ type: Schema.Literal("integer"), value: Schema.Number }),
  Schema.Struct({ type: Schema.Literal("float"), value: Schema.Number }),
  /** `HH:MM`, or `HH:MM:SS`. */
  Schema.Struct({ type: Schema.Literal("time"), value: Schema.String }),
  Schema.Struct({
    type: Schema.Literal("date_absolute"),
    unixSeconds: Schema.Number,
  }),
  /** An amount, a unit and a direction: `3d_ago`, `1w_from_now`. */
  Schema.Struct({
    type: Schema.Literal("date_relative"),
    value: Schema.String,
  }),
  Schema.Struct({ type: Schema.Literal("date_range"), value: DateTimeRange }),
  Schema.Struct({ type: Schema.Literal("enum"), value: Schema.String }),
  Schema.Struct({
    type: Schema.Literal("enum_list"),
    value: Schema.Array(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("entity_list"),
    value: Schema.Array(PowerSearchEntity),
  }),
  /** Text its operator's `Editor` and `getString` read. */
  Schema.Struct({ type: Schema.Literal("custom"), value: Schema.String }),
]);

export type FilterValue =
  | typeof FlatFilterValue.Type
  | {
      readonly type: "nested";
      readonly value: readonly PowerSearchFilter[];
    };

interface FilterShape {
  readonly field: string;
  readonly operator: string;
  readonly value: FilterValue;
  /** Keeps the filter from being edited or removed. */
  readonly isReadOnly?: boolean | undefined;
}
export type PowerSearchFilter = FilterShape;

export const FilterValue: Schema.Codec<FilterValue> = Schema.Union([
  FlatFilterValue,
  Schema.Struct({
    type: Schema.Literal("nested"),
    value: Schema.Array(
      Schema.suspend((): Schema.Codec<PowerSearchFilter> => PowerSearchFilter),
    ),
  }),
]);

export const PowerSearchFilter: Schema.Codec<PowerSearchFilter> = Schema.Struct(
  {
    field: Schema.String,
    operator: Schema.String,
    value: FilterValue,
    isReadOnly: Schema.optional(Schema.Boolean),
  },
);

/** A filter whose operator or value is not chosen yet. */
export const PartialFilter = Schema.Struct({
  field: Schema.String,
  operator: Schema.optional(Schema.String),
  value: Schema.optional(FilterValue),
  isReadOnly: Schema.optional(Schema.Boolean),
});
export type PartialFilter = typeof PartialFilter.Type;

export interface PowerSearchItem {
  readonly id: string;
  readonly label: string;
  /** An entity's picture, kept with the filter's value. */
  readonly photo?: string | undefined;
}

/**
 * What a value editor's list shows: every item, which the list filters by the
 * typed text, or with `filter: "none"` the answer to the last
 * `RequestedSearch`, shown as it is.
 */
export interface SearchSource {
  readonly items: readonly PowerSearchItem[];
  readonly filter?: "contains" | "none" | undefined;
}

export interface EnumItem {
  readonly value: string;
  readonly label: string;
}

export interface EmptyOperatorValue {
  readonly type: "empty";
}

export interface StringOperatorValue {
  readonly type: "string";
  /** Offers these items in place of a plain text input. */
  readonly searchSource?: SearchSource | undefined;
  /** Takes text no item has; `false` by default. */
  readonly isArbitraryStringAllowed?: boolean | undefined;
}

export interface StringListOperatorValue {
  readonly type: "string_list";
  /** The items the list offers; without it any text is taken. */
  readonly searchSource?: SearchSource | undefined;
  /** Takes text no item has; `false` by default. */
  readonly isArbitraryStringAllowed?: boolean | undefined;
}

export interface NumberOperatorValue {
  readonly type: "integer" | "float";
  readonly minValue?: number | undefined;
  readonly maxValue?: number | undefined;
  readonly units?: string | undefined;
}

export interface TimeOperatorValue {
  readonly type: "time";
  /** `HH:MM`. */
  readonly minValue?: string | undefined;
  readonly maxValue?: string | undefined;
}

export interface DateAbsoluteOperatorValue {
  readonly type: "date_absolute";
  /**
   * `false` makes the value an instant with a time of day, read and written
   * in `timezoneID`, else the viewer's zone. By default it is a calendar day.
   */
  readonly isDateOnly?: boolean | undefined;
}

export interface DateRelativeOperatorValue {
  readonly type: "date_relative";
  /** Offers past dates; `true` by default. */
  readonly isPastAllowed?: boolean | undefined;
  /** Offers future dates; `true` by default. */
  readonly isFutureAllowed?: boolean | undefined;
}

export interface DateRangeFilterPreset {
  readonly label: string;
  readonly value: DateTimeRange;
}

export interface DateRangeOperatorValue {
  readonly type: "date_range";
  /** Ranges to pick by name, such as "Last 7 days". */
  readonly intervalDatePresets?: readonly DateRangeFilterPreset[] | undefined;
}

export interface EnumOperatorValue {
  readonly type: "enum" | "enum_list";
  readonly values: readonly EnumItem[];
}

export interface EntityListOperatorValue {
  readonly type: "entity_list";
  /** The items the list offers; without it any text is taken. */
  readonly searchSource?: SearchSource | undefined;
  /** Takes text no item has; `false` by default. */
  readonly isArbitraryStringAllowed?: boolean | undefined;
  /** Draws an item in the list in place of its label. */
  readonly renderItem?:
    | (<M>(h: Html.H<M>, item: PowerSearchItem) => View.Input<M>)
    | undefined;
}

/** What a `custom` operator's `Editor` is handed. */
export interface CustomEditorProps<M> {
  /** For a component the editor draws: a group can hold several editors. */
  readonly key: string;
  readonly value: string | null;
  readonly placeholder: string;
  readonly isDisabled: boolean;
  /** The message that sets the value; `null` clears it. */
  readonly onChange: (value: string | null) => M;
  /** The message that sets the value and saves the filter. */
  readonly onSave: (value: string | null) => M;
}

export interface CustomOperatorValue {
  readonly type: "custom";
  readonly Editor: <M>(
    h: Html.H<M>,
    props: CustomEditorProps<M>,
  ) => View.Input<M>;
  /** The value as its token reads. */
  readonly getString: (value: string) => string;
}

export interface NestedOperatorValue {
  readonly type: "nested";
}

export type OperatorValue =
  | EmptyOperatorValue
  | StringOperatorValue
  | StringListOperatorValue
  | NumberOperatorValue
  | TimeOperatorValue
  | DateAbsoluteOperatorValue
  | DateRelativeOperatorValue
  | DateRangeOperatorValue
  | EnumOperatorValue
  | EntityListOperatorValue
  | CustomOperatorValue
  | NestedOperatorValue;

export interface PowerSearchOperator {
  readonly key: string;
  readonly label: string;
  readonly value: OperatorValue;
  /**
   * Suggests the operator's complete filters for a typed value alone: typing
   * "fiction" offers `Genre is Fiction`. The field's
   * `isValueMatchAllowed: false` turns these off too; `false` by default.
   */
  readonly isValueOnlyMatchAllowed?: boolean | undefined;
}

export interface PowerSearchField {
  readonly key: string;
  readonly label: string;
  readonly operators: readonly PowerSearchOperator[];
  /** Drawn before the field's name in the list. */
  readonly icon?: Glyph | IconName | undefined;
  /** The operator a new filter starts with; the first by default. */
  readonly defaultOperator?: string | undefined;
  /** The heading the field lists under. */
  readonly group?: string | undefined;
  readonly description?: string | undefined;
  /** Other texts that find the field. */
  readonly typeaheadAliases?: readonly string[] | undefined;
  /** The shortest text that finds the field. */
  readonly typeaheadMinQueryLength?: number | undefined;
  /** Suggests complete filters from typed values; `true` by default. */
  readonly isValueMatchAllowed?: boolean | undefined;
}

export interface PowerSearchConfig {
  readonly name: string;
  readonly fields: readonly PowerSearchField[];
  /** The field that typed text alone searches. */
  readonly contentSearchFieldKey?: string | undefined;
}

/** The config as a component's prop, which DevTools logs by name. */
export const PowerSearchConfigProp = Schema.declare(
  (u): u is PowerSearchConfig => Predicate.hasProperty(u, "fields"),
  {
    expected: "a PowerSearch config",
    toCodecJson: () =>
      Schema.link<PowerSearchConfig>()(Schema.String, {
        decode: SchemaGetter.forbidden(() => "a config has no JSON form"),
        encode: SchemaGetter.transform(({ name }) => name),
      }),
  },
);

export const findField = (
  config: PowerSearchConfig,
  fieldKey: string,
): PowerSearchField | undefined =>
  config.fields.find(({ key }) => key === fieldKey);

export const findOperator = (
  field: PowerSearchField | undefined,
  operatorKey: string | undefined,
): PowerSearchOperator | undefined =>
  field?.operators.find(({ key }) => key === operatorKey);

export const defaultOperatorOf = (
  field: PowerSearchField | undefined,
): PowerSearchOperator | undefined =>
  field?.defaultOperator === undefined
    ? field?.operators[0]
    : findOperator(field, field.defaultOperator);

type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "enum"
  | "enum_list"
  | "string_list";

interface FieldTypeToValue {
  readonly string: string;
  readonly number: number;
  readonly boolean: boolean;
  /** A number is Unix seconds. */
  readonly date: DateTime.DateTime | Date | number;
  readonly enum: string;
  readonly enum_list: readonly string[];
  readonly string_list: readonly string[];
}

export interface FieldDefinition<
  K extends string = string,
  T extends FieldType = FieldType,
> {
  readonly key: K;
  readonly type: T;
  /** The key by default. */
  readonly label?: string | undefined;
  /** The choices of an `enum` or `enum_list` field. */
  readonly enumValues?: readonly EnumItem[] | undefined;
}

export type InferData<D extends readonly FieldDefinition[]> = {
  readonly [F in D[number] as F["key"]]: FieldTypeToValue[F["type"]];
};

const operator =
  (value: OperatorValue) =>
  (key: string, label: string): PowerSearchOperator => ({ key, label, value });

const text = operator({ type: "string" });
const number = operator({ type: "float" });
const day = operator({ type: "date_absolute" });
const nothing = operator({ type: "empty" });

const STRING_OPERATORS = [
  text("contains", "contains"),
  text("not_contains", "does not contain"),
  text("starts_with", "starts with"),
  text("not_starts_with", "does not start with"),
  text("ends_with", "ends with"),
  text("not_ends_with", "does not end with"),
  text("is", "is"),
  text("is_not", "is not"),
];

const NUMBER_OPERATORS = [
  number("equals", "is"),
  number("not_equals", "is not"),
  number("greater_than", "is greater than"),
  number("less_than", "is less than"),
  number("greater_than_or_equal", "is greater than or equal to"),
  number("less_than_or_equal", "is less than or equal to"),
];

const DATE_OPERATORS = [
  day("before", "is before"),
  day("after", "is after"),
  operator({ type: "date_range" })("between", "is between"),
];

const BOOLEAN_OPERATORS = [
  nothing("is_true", "is true"),
  nothing("is_false", "is false"),
];

const listOperators = (value: OperatorValue) => [
  operator(value)("is_any_of", "is any of"),
  operator(value)("is_none_of", "is none of"),
];

const operatorsOf = ({
  type,
  enumValues: values = [],
}: FieldDefinition): Pick<
  PowerSearchField,
  "defaultOperator" | "operators"
> => {
  switch (type) {
    case "string": {
      return { defaultOperator: "contains", operators: STRING_OPERATORS };
    }
    case "number": {
      return { defaultOperator: "equals", operators: NUMBER_OPERATORS };
    }
    case "date": {
      return { defaultOperator: "after", operators: DATE_OPERATORS };
    }
    case "boolean": {
      return { defaultOperator: "is_true", operators: BOOLEAN_OPERATORS };
    }
    case "enum": {
      return {
        defaultOperator: "is",
        operators: [
          operator({ type: "enum", values })("is", "is"),
          operator({ type: "enum", values })("is_not", "is not"),
          ...listOperators({ type: "enum_list", values }),
        ],
      };
    }
    case "enum_list": {
      return {
        defaultOperator: "is_any_of",
        operators: listOperators({ type: "enum_list", values }),
      };
    }
    case "string_list": {
      return {
        defaultOperator: "is_any_of",
        operators: listOperators({ type: "string_list" }),
      };
    }
  }
};

export const isTimeAllowed = (operator: OperatorValue, time: string): boolean =>
  operator.type !== "time" ||
  (time >= (operator.minValue ?? "") && time <= (operator.maxValue ?? "24"));

const SECONDS_BY_UNIT = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86_400,
  week: 604_800,
  month: 2_592_000,
  year: 31_536_000,
} as const;

/** The instant a range's end names at `now`, in Unix seconds. */
export const resolveDateTimeRangePart = (
  part: DateTimeRangePart,
  now: DateTime.DateTime,
): number => {
  const nowSeconds = DateTime.toEpochMillis(now) / 1000;
  switch (part.type) {
    case "NOW": {
      return Math.floor(nowSeconds);
    }
    case "ABSOLUTE": {
      return part.unixSeconds;
    }
    case "RELATIVE": {
      return Math.floor(
        nowSeconds - part.backValue * SECONDS_BY_UNIT[part.unit],
      );
    }
  }
};

const STRING_MATCHERS: Readonly<
  Record<string, (field: string, target: string) => boolean>
> = {
  contains: (field, target) => field.includes(target),
  not_contains: (field, target) => !field.includes(target),
  starts_with: (field, target) => field.startsWith(target),
  not_starts_with: (field, target) => !field.startsWith(target),
  ends_with: (field, target) => field.endsWith(target),
  not_ends_with: (field, target) => !field.endsWith(target),
  is: (field, target) => field === target,
  is_not: (field, target) => field !== target,
};

const NUMBER_MATCHERS: Readonly<
  Record<string, (field: number, target: number) => boolean>
> = {
  equals: (field, target) => field === target,
  not_equals: (field, target) => field !== target,
  greater_than: (field, target) => field > target,
  less_than: (field, target) => field < target,
  greater_than_or_equal: (field, target) => field >= target,
  less_than_or_equal: (field, target) => field <= target,
};

const unixSecondsOf = (field: unknown): number | undefined => {
  if (typeof field === "number") return field;
  if (field instanceof Date) return Math.floor(field.getTime() / 1000);
  return DateTime.isDateTime(field)
    ? Math.floor(DateTime.toEpochMillis(field) / 1000)
    : undefined;
};

const stringsOf = (field: unknown): readonly string[] | undefined => {
  if (typeof field === "string") return [field];
  return Array.isArray(field) &&
    field.every((item): item is string => typeof item === "string")
    ? field
    : undefined;
};

const matchesFilter = (
  row: object,
  { field: fieldKey, operator: operatorKey, value }: PowerSearchFilter,
  now: DateTime.DateTime,
): boolean => {
  const field: unknown = Reflect.get(row, fieldKey);
  switch (value.type) {
    case "empty": {
      if (operatorKey === "is_true") return Boolean(field);
      return operatorKey === "is_false" ? !field : true;
    }
    case "string": {
      return (
        typeof field === "string" &&
        (STRING_MATCHERS[operatorKey]?.(
          field.toLowerCase(),
          value.value.toLowerCase(),
        ) ??
          true)
      );
    }
    case "integer":
    case "float": {
      return (
        typeof field === "number" &&
        (NUMBER_MATCHERS[operatorKey]?.(field, value.value) ?? true)
      );
    }
    case "date_absolute": {
      const at = unixSecondsOf(field);
      if (at === undefined) return false;
      if (operatorKey === "before") return at < value.unixSeconds;
      return operatorKey === "after" ? at > value.unixSeconds : true;
    }
    case "date_range": {
      const at = unixSecondsOf(field);
      if (at === undefined) return false;
      return (
        operatorKey !== "between" ||
        (at >= resolveDateTimeRangePart(value.value.start, now) &&
          at <= resolveDateTimeRangePart(value.value.end, now))
      );
    }
    case "enum": {
      if (typeof field !== "string") return false;
      if (operatorKey === "is") return field === value.value;
      return operatorKey === "is_not" ? field !== value.value : true;
    }
    case "enum_list":
    case "string_list": {
      const strings = stringsOf(field);
      if (strings === undefined) return false;
      const hasAny = strings.some((item) => value.value.includes(item));
      if (operatorKey === "is_any_of") return hasAny;
      return operatorKey === "is_none_of" ? !hasAny : true;
    }
    case "time":
    case "date_relative":
    case "entity_list":
    case "custom":
    case "nested": {
      return true;
    }
  }
};

/**
 * The rows of `data` every filter keeps, by the operators
 * `createPowerSearchConfig` gives. A filter with an operator of the app's own,
 * or a `time`, `date_relative`, `entity_list`, `custom` or `nested` value,
 * keeps every row, as Astryx's does: the app applies those. `now` is what a
 * range relative to the present counts from; the current time by default.
 */
export const applyFilters = <T extends object>(
  filters: readonly PowerSearchFilter[],
  data: readonly T[],
  now: DateTime.DateTime = DateTime.nowUnsafe(),
): readonly T[] =>
  filters.length === 0
    ? data
    : data.filter((row) =>
        filters.every((filter) => matchesFilter(row, filter, now)),
      );

/**
 * Astryx's `usePowerSearchConfig` without the hook: the config of a list of
 * fields, and `applyFilters` for the rows they describe. Call it once, outside
 * a view.
 */
export const createPowerSearchConfig = <
  const D extends readonly FieldDefinition[],
>(
  definitions: D,
  name = "PowerSearchConfig",
): {
  readonly config: PowerSearchConfig;
  readonly applyFilters: <T extends InferData<D>>(
    filters: readonly PowerSearchFilter[],
    data: readonly T[],
    now?: DateTime.DateTime,
  ) => readonly T[];
} => ({
  config: {
    name,
    fields: definitions.map((definition) => ({
      key: definition.key,
      label: definition.label ?? definition.key,
      ...operatorsOf(definition),
    })),
  },
  applyFilters,
});
