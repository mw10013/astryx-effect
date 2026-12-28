// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `PowerSearchFilterEditor`: the field, the operator and the value of
 * one filter, with the look of Astryx 0.7.35
 * `PowerSearch/PowerSearchEditPopover.tsx` and `PowerSearchValueEditor.tsx`.
 * `PowerSearch` shows it in its popover, and a `components` override can draw
 * it inside its own.
 *
 * It keeps a draft of `filter` and sends it when saved. The value's control is
 * one of this library's fields, whose behavior is the kit's, and the whole is
 * the kit's `Form`: Enter in a field saves a complete filter. Escape is the
 * popover's.
 */

import { containerPaddingInlineVarStyles } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import type * as KitCombobox from "effect/ui/kit/Combobox";
import * as KitForm from "effect/ui/kit/Form";
import * as KitTimeField from "effect/ui/kit/TimeField";
import * as Mount from "effect/ui/Mount";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { CheckboxList } from "./CheckboxList.ts";
import { DateInput } from "./DateInput.ts";
import { DateRangeInput } from "./DateRangeInput.ts";
import { HStack } from "./HStack.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { NumberInput } from "./NumberInput.ts";
import {
  type DateRangeOperatorValue,
  defaultOperatorOf,
  type EntityListOperatorValue,
  type EnumItem,
  type FilterValue,
  FilterValue as FilterValueSchema,
  findField,
  findOperator,
  type OperatorValue,
  PartialFilter,
  type PowerSearchConfig,
  PowerSearchConfigProp,
  PowerSearchFilter,
  type PowerSearchItem,
  resolveDateTimeRangePart,
  type SearchSource,
  type StringListOperatorValue,
  type StringOperatorValue,
} from "./powerSearchConfig.ts";
import {
  dateZone,
  relativeDateOptions,
  unixSecondsOfWallClock,
  wallClockOf,
} from "./powerSearchFormat.ts";
import { searchItems } from "./powerSearchSuggestions.ts";
import { RadioList } from "./RadioList.ts";
import { Selector } from "./Selector.ts";
import { TextInput } from "./TextInput.ts";
import { TimeInput } from "./TimeInput.ts";
import { Tokenizer } from "./Tokenizer.ts";
import { TreeList, type TreeListItemData } from "./TreeList.ts";
import { Typeahead } from "./Typeahead.ts";
import { VStack } from "./VStack.ts";

const CHIP_ROW_COLLAPSE = "@container (max-width: 399px)";

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearchEditPopover.tsx`.
const styles = stylex.create({
  container: {
    overflow: "hidden",
    containerType: "inline-size",
  },
  content: {
    padding: spacingVars["--spacing-4"],
  },
  chipRow: {
    flexWrap: { default: "nowrap", [CHIP_ROW_COLLAPSE]: "wrap" },
  },
  chipRowWrapped: {
    flexWrap: "wrap",
  },
  footer: {
    padding: spacingVars["--spacing-3"],
    paddingTop: 0,
  },
  fieldSelector: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  operatorSelector: {
    flexGrow: 1,
    flexShrink: 0,
    maxWidth: "100%",
  },
  valueEditor: {
    flexGrow: 2,
    minWidth: 0,
  },
  valueEditorFullWidth: {
    flexBasis: "100%",
  },
  nestedRootLabel: {
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
  },
  nestedFieldSelector: {
    flexShrink: 0,
    width: 200,
    maxWidth: "100%",
  },
  nestedOperatorSelector: {
    flexShrink: 0,
    width: 180,
    maxWidth: "100%",
  },
  nestedValueEditor: {
    flexGrow: 2,
    flexShrink: 1,
    minWidth: 0,
  },
});

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearchBottomSheet.tsx`.
const sheetStyles = stylex.create({
  form: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
  },
  body: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
    paddingBlockEnd: spacingVars["--spacing-4"],
  },
  section: {
    padding: spacingVars["--spacing-3"],
    borderRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-muted"],
  },
  input: { paddingBlockStart: spacingVars["--spacing-1"] },
  nested: { containerType: "inline-size", overflow: "hidden" },
  footer: {
    position: "sticky",
    insetBlockEnd: 0,
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    backgroundColor: colorVars["--color-background-surface"],
  },
  action: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 44 },
});

/** A search one of the editor's lists asks for, as its text changes. */
export interface PowerSearchQuery {
  readonly field: string;
  readonly operator: string;
  readonly query: string;
}

/** What an editor is handed, Astryx's names and values. */
export interface PowerSearchEditorProps<M> {
  readonly config: PowerSearchConfig;
  /** The filter to start from. */
  readonly filter: PartialFilter;
  /** `edit` offers Delete. */
  readonly mode: "create" | "edit";
  /** The saved filter, or `null` to delete it. */
  readonly onSave: (filter: PowerSearchFilter | null) => M;
  readonly onCancel: () => M;
  /** "Apply" by default. */
  readonly saveButtonLabel?: string | undefined;
  /** Disables the controls and leaves out Delete. */
  readonly isReadOnly?: boolean | undefined;
  /** The zone dates are read and written in, as `PowerSearch`'s. */
  readonly timezoneID?: string | undefined;
  /** The most rows a list of items shows; 10 by default. */
  readonly maxOperatorMenuItems?: number | undefined;
  /** The text the value's list opens with. */
  readonly openingQuery?: string | undefined;
  /** The message for a list's search, for a `searchSource` the app answers. */
  readonly onSearch?: ((search: PowerSearchQuery) => M | undefined) | undefined;
}

export interface PowerSearchFilterEditorOptions<
  M,
> extends PowerSearchEditorProps<M> {
  /** Names the instance under its parent; a new filter needs a new one. */
  readonly key?: string | undefined;
  /**
   * `bottom-sheet` lays the editor out for the sheet that names its field:
   * choices as rows, nothing saved before its button. `popover` by default.
   */
  readonly presentation?: "popover" | "bottom-sheet" | undefined;
}

export const PowerSearchFilterEditorOmittedProps = {} satisfies OmittedProps;

interface Draft {
  readonly id: number;
  readonly field: string;
  readonly operator: string | undefined;
  readonly value: FilterValue | undefined;
  /** The parts of a date and time picked so far, until there are both. */
  readonly day: DateTime.Utc | null;
  readonly time: KitTimeField.TimeOfDay | null;
  readonly query: string;
  readonly children: readonly Draft[];
}

const DraftSchema: Schema.Codec<Draft, unknown> = Schema.Struct({
  id: Schema.Number,
  field: Schema.String,
  operator: Schema.UndefinedOr(Schema.String),
  value: Schema.UndefinedOr(FilterValueSchema),
  day: Schema.NullOr(Schema.DateTimeUtc),
  time: Schema.NullOr(KitTimeField.TimeOfDay),
  query: Schema.String,
  children: Schema.Array(
    Schema.suspend((): Schema.Codec<Draft, unknown> => DraftSchema),
  ),
});

const ROOT = 0;

const emptyDraft = (
  id: number,
  field: string,
  operator: string | undefined,
): Draft => ({
  id,
  field,
  operator,
  value: undefined,
  day: null,
  time: null,
  query: "",
  children: [],
});

const operatorOf = (
  config: PowerSearchConfig,
  { field, operator }: Pick<Draft, "field" | "operator">,
) => findOperator(findField(config, field), operator);

const draftsOf = (filter: PartialFilter, query: string) => {
  let nextId = ROOT;
  const draftOf = ({ field, operator, value }: PartialFilter): Draft => ({
    ...emptyDraft(nextId++, field, operator),
    value,
    children: value?.type === "nested" ? value.value.map(draftOf) : [],
  });
  return { draft: { ...draftOf(filter), query }, nextId };
};

const updateDraft = (
  draft: Draft,
  id: number,
  update: (draft: Draft) => Draft,
): Draft =>
  draft.id === id
    ? update(draft)
    : {
        ...draft,
        children: draft.children.map((child) => updateDraft(child, id, update)),
      };

const removeDraft = (draft: Draft, id: number): Draft => ({
  ...draft,
  children: draft.children
    .filter((child) => child.id !== id)
    .map((child) => removeDraft(child, id)),
});

const isTimeAllowed = (operator: OperatorValue, time: string): boolean =>
  operator.type !== "time" ||
  (time >= (operator.minValue ?? "") && time <= (operator.maxValue ?? "24"));

/** The draft as a filter, once every part of it has a value. */
const filterOf = (
  config: PowerSearchConfig,
  draft: Draft,
): PowerSearchFilter | undefined => {
  const operator = operatorOf(config, draft);
  if (operator === undefined) return undefined;
  const filter = { field: draft.field, operator: operator.key };
  if (operator.value.type === "empty") {
    return { ...filter, value: { type: "empty" } };
  }
  if (operator.value.type === "nested") {
    const filters = draft.children.flatMap(
      (child) => filterOf(config, child) ?? [],
    );
    return filters.length === 0 || filters.length < draft.children.length
      ? undefined
      : { ...filter, value: { type: "nested", value: filters } };
  }
  const { value } = draft;
  return value === undefined ||
    (value.type === "time" && !isTimeAllowed(operator.value, value.value))
    ? undefined
    : { ...filter, value };
};

const EditorMessage = UiSchema.TaggedEnum({
  ReadClock: { now: Schema.DateTimeUtc },
  PickedField: { id: Schema.Number, field: Schema.String },
  PickedOperator: { id: Schema.Number, operator: Schema.String },
  /** `isFinal` saves the filter too, unless it is one row of a nested one. */
  ChangedValue: {
    id: Schema.Number,
    value: Schema.NullOr(FilterValueSchema),
    isFinal: Schema.Boolean,
  },
  PickedDay: { id: Schema.Number, day: Schema.NullOr(Schema.DateTimeUtc) },
  PickedTime: {
    id: Schema.Number,
    time: Schema.NullOr(KitTimeField.TimeOfDay),
  },
  TypedQuery: { id: Schema.Number, query: Schema.String },
  PressedAdd: { id: Schema.Number },
  PressedRemove: { id: Schema.Number },
  SubmittedEditor: {},
  PressedDelete: {},
  PressedCancel: {},
});
type EditorMessage = typeof EditorMessage.Type;

const EditorEvents = UiSchema.TaggedEnum({
  Saved: { filter: Schema.NullOr(PowerSearchFilter) },
  Cancelled: {},
  Searched: {
    field: Schema.String,
    operator: Schema.String,
    query: Schema.String,
  },
});

/** A field's own input, before a button in it such as the calendar's. */
const TEXT_FIELD = "[data-astryx-field-editor]:not(:disabled)";
const FOCUSABLE =
  ":is(input, button, select, textarea, a[href], [tabindex]):not(:disabled, [tabindex='-1'])";

/** Focuses the value's control once the popover has placed it. */
const FocusFirstControl = Mount.make(
  "PowerSearch.FocusFirstControl",
  {},
  (cell: HTMLElement) =>
    Effect.callback<undefined>((resume) => {
      const frame = requestAnimationFrame(() => {
        const control =
          cell.querySelector<HTMLElement>(TEXT_FIELD) ??
          cell.querySelector<HTMLElement>(FOCUSABLE);
        control?.focus();
        resume(Effect.succeed(undefined));
      });
      return Effect.sync(() => {
        cancelAnimationFrame(frame);
      });
    }).pipe(Effect.as(Component.noop)),
);

const partsOf = (
  { value, day, time }: Draft,
  timezoneID: string | undefined,
): Pick<Draft, "day" | "time"> => {
  if (value?.type !== "date_absolute") return { day, time };
  const wall = wallClockOf(value.unixSeconds, dateZone(timezoneID, false));
  return { day: wall.day, time: KitTimeField.TimeOfDay.make(wall.time) };
};

const withParts = (
  draft: Draft,
  timezoneID: string | undefined,
  picked: Partial<Pick<Draft, "day" | "time">>,
): Draft => {
  const { day, time } = { ...partsOf(draft, timezoneID), ...picked };
  return {
    ...draft,
    day,
    time,
    value:
      day === null || time === null
        ? undefined
        : {
            type: "date_absolute",
            unixSeconds: unixSecondsOfWallClock(
              day,
              dateZone(timezoneID, false),
              time,
            ),
          },
  };
};

interface EditorContext {
  readonly h: Html.H<EditorMessage>;
  readonly config: PowerSearchConfig;
  readonly isDisabled: boolean;
  readonly timezoneID: string | undefined;
  /** The epoch until `isClockRead`; no date's control is drawn before. */
  readonly now: DateTime.Utc;
  readonly isClockRead: boolean;
  readonly limit: number;
  readonly openingQuery: string | undefined;
  readonly isSheet: boolean;
}

const valueKey = ({ field, operator }: Draft) => `${field}:${operator ?? ""}`;

/** Tells the value's control from those of the group's other filters. */
const controlKey = (draft: Draft) =>
  `value-${String(draft.id)}-${valueKey(draft)}`;

const valueField = (draft: Draft) => ({
  key: controlKey(draft),
  isLabelHidden: true,
});

/** The rows of a value's list, with the typed text as one when it is taken. */
const listItems = (
  source: SearchSource | undefined,
  { query }: Draft,
  valueOf: (item: PowerSearchItem) => string,
  limit: number,
  options: {
    readonly isTextTaken: boolean;
    readonly picked: readonly KitCombobox.ComboboxItem[];
  },
): Pick<KitCombobox.ComboboxProps, "items" | "filteredItems" | "limit"> => {
  const toItem = (item: PowerSearchItem) => ({
    value: valueOf(item),
    label: item.label,
  });
  const found = searchItems(source, query).slice(0, limit).map(toItem);
  const text = query.trim();
  const isNew =
    text !== "" &&
    ![...found, ...options.picked].some(({ label }) => label === text);
  return {
    items: [...options.picked, ...(source?.items.map(toItem) ?? [])],
    filteredItems:
      options.isTextTaken && isNew
        ? [...found, { value: text, label: `Create "${text}"` }]
        : found,
    limit,
  };
};

const labelOfItem = ({ label }: PowerSearchItem) => label;

const typed = (id: number, inputValue: string) =>
  EditorMessage.TypedQuery({ id, query: inputValue });

/** A list of values, each a token: `string_list`, `enum_list`, `entity_list`. */
const listEditor = (
  { h, isDisabled, limit, openingQuery }: EditorContext,
  draft: Draft,
  options: {
    readonly label: string;
    readonly placeholder: string;
    readonly source: SearchSource | undefined;
    readonly isTextTaken: boolean;
    readonly valueOf: (item: PowerSearchItem) => string;
    readonly picked: readonly KitCombobox.ComboboxItem[];
    readonly toValue: (values: readonly string[]) => FilterValue;
    readonly renderItem?: EntityListOperatorValue["renderItem"];
    readonly limit?: number;
  },
) => {
  const { renderItem, source } = options;
  const byValue = new Map(
    source?.items.map((item) => [options.valueOf(item), item]),
  );
  return Tokenizer(h, {
    ...valueField(draft),
    label: options.label,
    openingQuery,
    props: {
      ...listItems(source, draft, options.valueOf, options.limit ?? limit, {
        isTextTaken: options.isTextTaken,
        picked: options.picked,
      }),
      value: options.picked.map(({ value }) => value),
      placeholder: options.placeholder,
      disabled: isDisabled,
      openOnInputClick: source !== undefined,
    },
    renderItem:
      renderItem &&
      ((row) => {
        const item = byValue.get(row.value);
        return item === undefined ? row.label : renderItem(h, item);
      }),
    onEmit: {
      Picked: ({ value }) => {
        const values = Array.isArray(value) ? value : [];
        return EditorMessage.ChangedValue({
          id: draft.id,
          value: values.length === 0 ? null : options.toValue(values),
          isFinal: false,
        });
      },
      RequestedInputValue: ({ inputValue }) => typed(draft.id, inputValue),
    },
  });
};

const stringEditor = (
  context: EditorContext,
  draft: Draft,
  operator: StringOperatorValue,
) => {
  const { h, isDisabled } = context;
  const { id, value } = draft;
  const text = value?.type === "string" ? value.value : "";
  const change = (next: string, isFinal: boolean) =>
    EditorMessage.ChangedValue({
      id,
      value: { type: "string", value: next },
      isFinal,
    });
  if (operator.searchSource === undefined) {
    return TextInput(h, {
      ...valueField(draft),
      label: "Value",
      placeholder: "Enter value…",
      props: { value: text, disabled: isDisabled },
      onUpdate: ({ value: next }) => change(next, false),
    });
  }
  return Typeahead(h, {
    ...valueField(draft),
    label: "Value",
    openingQuery: context.openingQuery,
    props: {
      ...listItems(operator.searchSource, draft, labelOfItem, context.limit, {
        isTextTaken: operator.isArbitraryStringAllowed === true,
        picked: text === "" ? [] : [{ value: text, label: text }],
      }),
      value: text === "" ? null : text,
      placeholder: "Search…",
      disabled: isDisabled,
    },
    onEmit: {
      Picked: ({ value: picked }) =>
        typeof picked === "string"
          ? change(picked, true)
          : EditorMessage.ChangedValue({ id, value: null, isFinal: false }),
      // A pick writes its label as the text, which searches nothing.
      RequestedInputValue: ({ inputValue, reason }) =>
        typed(id, reason === "item-press" ? "" : inputValue),
    },
  });
};

const stringListEditor = (
  context: EditorContext,
  draft: Draft,
  { searchSource, isArbitraryStringAllowed }: StringListOperatorValue,
) =>
  listEditor(context, draft, {
    label: "Values",
    placeholder: "Add values…",
    source: searchSource,
    isTextTaken:
      searchSource === undefined || isArbitraryStringAllowed === true,
    valueOf: labelOfItem,
    picked:
      draft.value?.type === "string_list"
        ? draft.value.value.map((value) => ({ value, label: value }))
        : [],
    toValue: (value) => ({ type: "string_list", value }),
  });

const entityListEditor = (
  context: EditorContext,
  draft: Draft,
  {
    searchSource,
    isArbitraryStringAllowed,
    renderItem,
  }: EntityListOperatorValue,
) => {
  const entities = draft.value?.type === "entity_list" ? draft.value.value : [];
  const known = new Map(
    [...(searchSource?.items ?? []), ...entities].map((item) => [
      item.id,
      item,
    ]),
  );
  return listEditor(context, draft, {
    label: "Entities",
    placeholder: "Search…",
    source: searchSource,
    isTextTaken:
      searchSource === undefined || isArbitraryStringAllowed === true,
    valueOf: ({ id }) => id,
    picked: entities.map(({ id, label }) => ({ value: id, label })),
    toValue: (ids) => ({
      type: "entity_list",
      value: ids.map((id) => known.get(id) ?? { id, label: id }),
    }),
    renderItem,
  });
};

const rangeEditor = (
  { h, isDisabled, timezoneID, now }: EditorContext,
  draft: Draft,
  { intervalDatePresets }: DateRangeOperatorValue,
) => {
  const { id, value } = draft;
  const zone = dateZone(timezoneID, true);
  const daysOf = ({
    start,
    end,
  }: Extract<FilterValue, { readonly type: "date_range" }>["value"]) => ({
    start: wallClockOf(resolveDateTimeRangePart(start, now), zone).day,
    end: wallClockOf(resolveDateTimeRangePart(end, now), zone).day,
  });
  const partOf = (day: DateTime.Utc) =>
    ({
      type: "ABSOLUTE",
      unixSeconds: unixSecondsOfWallClock(day, zone),
    }) as const;
  return DateRangeInput(h, {
    ...valueField(draft),
    label: "date range",
    hasClear: false,
    presets: intervalDatePresets?.map((preset) => ({
      label: preset.label,
      getRange: () => daysOf(preset.value),
    })),
    props: {
      value: value?.type === "date_range" ? daysOf(value.value) : null,
      today: now,
      disabled: isDisabled,
    },
    onEmit: {
      Picked: ({ range }) =>
        range === null
          ? undefined
          : EditorMessage.ChangedValue({
              id,
              value: {
                type: "date_range",
                value: { start: partOf(range.start), end: partOf(range.end) },
              },
              isFinal: false,
            }),
    },
  });
};

const valueEditor = (
  context: EditorContext,
  draft: Draft,
  operator: OperatorValue,
): View.Input<EditorMessage> => {
  const { h, isDisabled, timezoneID, now } = context;
  const { id, value } = draft;
  const change = (next: FilterValue | null, isFinal = false) =>
    EditorMessage.ChangedValue({ id, value: next, isFinal });
  switch (operator.type) {
    case "empty":
    case "nested": {
      return null;
    }
    case "string": {
      return stringEditor(context, draft, operator);
    }
    case "string_list": {
      return stringListEditor(context, draft, operator);
    }
    case "entity_list": {
      return entityListEditor(context, draft, operator);
    }
    case "integer":
    case "float": {
      const { type, minValue, maxValue, units } = operator;
      return NumberInput(h, {
        ...valueField(draft),
        label: "Value",
        placeholder: "Enter number…",
        units,
        props: {
          value:
            value?.type === "integer" || value?.type === "float"
              ? value.value
              : null,
          min: minValue,
          max: maxValue,
          format:
            type === "integer"
              ? { maximumFractionDigits: 0 }
              : { maximumFractionDigits: 20 },
          disabled: isDisabled,
        },
        onEmit: {
          Updated: ({ value: number }) =>
            change(number === null ? null : { type, value: number }),
          Committed: () => undefined,
        },
      });
    }
    case "time": {
      const isRefused =
        value?.type === "time" && !isTimeAllowed(operator, value.value);
      return TimeInput(h, {
        ...valueField(draft),
        label: "Time",
        props: {
          value:
            value?.type === "time" &&
            Schema.is(KitTimeField.TimeOfDay)(value.value)
              ? value.value
              : null,
          disabled: isDisabled,
          invalid: isRefused,
        },
        error: "Enter a time in the allowed range",
        onEmit: {
          Committed: ({ time }) =>
            change(time === null ? null : { type: "time", value: time }),
        },
      });
    }
    case "date_absolute": {
      if (operator.isDateOnly === false) {
        const { day, time } = partsOf(draft, timezoneID);
        return HStack(h, { gap: 2, wrap: "wrap" }).children(
          DateInput(h, {
            ...valueField(draft),
            label: "Date",
            props: { value: day, today: now, disabled: isDisabled },
            onEmit: {
              Picked: ({ date }) => EditorMessage.PickedDay({ id, day: date }),
            },
          }),
          TimeInput(h, {
            ...valueField(draft),
            label: "Time",
            props: { value: time, disabled: isDisabled },
            onEmit: {
              Committed: ({ time: next }) =>
                EditorMessage.PickedTime({ id, time: next }),
            },
          }),
        );
      }
      const zone = dateZone(timezoneID, true);
      return DateInput(h, {
        ...valueField(draft),
        label: "Date",
        props: {
          value:
            value?.type === "date_absolute"
              ? wallClockOf(value.unixSeconds, zone).day
              : null,
          today: now,
          disabled: isDisabled,
        },
        onEmit: {
          Picked: ({ date }) =>
            change(
              date && {
                type: "date_absolute",
                unixSeconds: unixSecondsOfWallClock(date, zone),
              },
            ),
        },
      });
    }
    case "date_range": {
      return rangeEditor(context, draft, operator);
    }
    case "date_relative": {
      return Selector(h, {
        ...valueField(draft),
        label: "Relative date",
        props: {
          items: relativeDateOptions(operator),
          value: value?.type === "date_relative" ? value.value : null,
          placeholder: "Select…",
          disabled: isDisabled,
        },
        onEmit: {
          Picked: ({ value: picked }) =>
            typeof picked === "string"
              ? change({ type: "date_relative", value: picked }, true)
              : undefined,
        },
      });
    }
    case "enum": {
      return Selector(h, {
        ...valueField(draft),
        label: "Value",
        props: {
          items: operator.values,
          value: value?.type === "enum" ? value.value : null,
          placeholder: "Select…",
          disabled: isDisabled,
        },
        onEmit: {
          Picked: ({ value: picked }) =>
            typeof picked === "string"
              ? change({ type: "enum", value: picked }, true)
              : undefined,
        },
      });
    }
    case "enum_list": {
      const labels = new Map(
        operator.values.map((item) => [item.value, item.label]),
      );
      return listEditor(context, draft, {
        label: "Values",
        placeholder: "Select values…",
        source: {
          items: operator.values.map((item) => ({
            id: item.value,
            label: item.label,
          })),
        },
        isTextTaken: false,
        valueOf: ({ id: item }) => item,
        picked:
          value?.type === "enum_list"
            ? value.value.map((item) => ({
                value: item,
                label: labels.get(item) ?? item,
              }))
            : [],
        toValue: (values) => ({ type: "enum_list", value: values }),
        limit: operator.values.length,
      });
    }
    case "custom": {
      return operator.Editor(h, {
        key: controlKey(draft),
        value: value?.type === "custom" ? value.value : null,
        placeholder: "Enter value…",
        isDisabled,
        onChange: (next) =>
          change(next === null ? null : { type: "custom", value: next }),
        onSave: (next) =>
          change(next === null ? null : { type: "custom", value: next }, true),
      });
    }
  }
};

/** Whether an operator has a control for its value that can be drawn now. */
const hasControl = (
  { isClockRead }: EditorContext,
  operator: OperatorValue | undefined,
): operator is OperatorValue =>
  operator !== undefined &&
  operator.type !== "empty" &&
  operator.type !== "nested" &&
  (isClockRead || !operator.type.startsWith("date_"));

const fieldSelector = (
  { h, config, isDisabled }: EditorContext,
  { id, field }: Draft,
) =>
  Selector(h, {
    isLabelHidden: true,
    key: `field-${String(id)}`,
    label: "Field",
    props: {
      items: config.fields.map(({ key, label }) => ({ value: key, label })),
      value: field,
      disabled: isDisabled,
    },
    onEmit: {
      Picked: ({ value }) =>
        typeof value === "string"
          ? EditorMessage.PickedField({ id, field: value })
          : undefined,
    },
  });

const operatorSelector = (
  { h, config, isDisabled }: EditorContext,
  { id, field, operator }: Draft,
  label = "Operator",
) =>
  Selector(h, {
    isLabelHidden: true,
    key: `operator-${String(id)}`,
    label,
    props: {
      items:
        findField(config, field)?.operators.map((option) => ({
          value: option.key,
          label: option.label,
        })) ?? [],
      value: operator ?? null,
      disabled: isDisabled,
    },
    onEmit: {
      Picked: ({ value }) =>
        typeof value === "string"
          ? EditorMessage.PickedOperator({ id, operator: value })
          : undefined,
    },
  });

/** Keeps the keys of a row's controls, such as Space and Home, from the tree. */
const ownKeys = <T extends "div" | "button">(
  element: ElementOf<EditorMessage, T>,
) => element.on("keydown", () => undefined);

const nestedRow = (context: EditorContext, draft: Draft) => {
  const { h, config } = context;
  const operator = operatorOf(config, draft)?.value;
  const box = (xstyle: stylex.StyleXStyles) =>
    withStyleX(elementOf(h, "div"), xstyle);
  return HStack(h, {
    gap: 2,
    vAlign: "center",
    xstyle: styles.chipRow,
  }).children(
    box(styles.nestedFieldSelector).children(fieldSelector(context, draft)),
    box(styles.nestedOperatorSelector).children(
      operatorSelector(context, draft),
    ),
    hasControl(context, operator) &&
      box(styles.nestedValueEditor)
        .key(valueKey(draft))
        .children(valueEditor(context, draft, operator)),
  );
};

const nestedRows = (
  context: EditorContext,
  parent: Draft,
): readonly TreeListItemData<EditorMessage>[] => {
  const { h, config, isDisabled } = context;
  const add: TreeListItemData<EditorMessage> = {
    id: `add-${String(parent.id)}`,
    label: ownKeys(
      Button(h, {
        label: "+ Add filter",
        variant: "ghost",
        size: "sm",
        onPress: EditorMessage.PressedAdd({ id: parent.id }),
      }),
    ),
  };
  return [
    ...parent.children.map((draft) => ({
      id: `filter-${String(draft.id)}`,
      label: ownKeys(nestedRow(context, draft)),
      isExpanded: true,
      children:
        operatorOf(config, draft)?.value.type === "nested"
          ? nestedRows(context, draft)
          : undefined,
      endContent: isDisabled
        ? undefined
        : IconButton(h, {
            label: "Remove filter",
            icon: Icon(h, { icon: "close", size: "sm" }),
            variant: "ghost",
            size: "sm",
            onPress: EditorMessage.PressedRemove({ id: draft.id }),
          }),
    })),
    ...(isDisabled ? [] : [add]),
  ];
};

const nestedEditor = (context: EditorContext, draft: Draft) => {
  const { h, config } = context;
  const operators = findField(config, draft.field)?.operators ?? [];
  return TreeList(h, {
    "aria-label": "Filters",
    items: [
      {
        id: "root",
        label: ownKeys(
          withStyleX(elementOf(h, "div"), styles.nestedRootLabel),
        ).children(
          operators.length > 1 && !context.isSheet
            ? withStyleX(elementOf(h, "div"), styles.operatorSelector).children(
                operatorSelector(context, draft, "Group operator"),
              )
            : (operatorOf(config, draft)?.label ?? "Group"),
        ),
        isExpanded: true,
        children: nestedRows(context, draft),
      },
    ],
  });
};

const flatEditor = (context: EditorContext, draft: Draft) => {
  const { h, config } = context;
  const operator = operatorOf(config, draft)?.value;
  const operators = findField(config, draft.field)?.operators ?? [];
  const isDateTime =
    operator?.type === "date_absolute" && operator.isDateOnly === false;
  return HStack(h, {
    gap: 2,
    xstyle: [styles.chipRow, isDateTime && styles.chipRowWrapped],
  }).children(
    withStyleX(elementOf(h, "div"), styles.fieldSelector).children(
      fieldSelector(context, draft),
    ),
    (operators.length > 1 ||
      (operators.length > 0 && operator?.type !== "empty")) &&
      withStyleX(elementOf(h, "div"), styles.operatorSelector).children(
        operatorSelector(context, draft),
      ),
    hasControl(context, operator) &&
      withStyleX(elementOf(h, "div"), [
        styles.valueEditor,
        isDateTime && styles.valueEditorFullWidth,
      ])
        .key(valueKey(draft))
        .onMount(FocusFirstControl())
        .children(valueEditor(context, draft, operator)),
  );
};

const choiceRows = (
  { h, isDisabled }: EditorContext,
  draft: Draft,
  label: string,
  items: readonly EnumItem[],
  toValue: (value: string) => FilterValue,
) => {
  const { id, value } = draft;
  return RadioList(
    h,
    {
      ...valueField(draft),
      label,
      props: {
        value:
          value?.type === "enum" || value?.type === "date_relative"
            ? value.value
            : null,
        disabled: isDisabled,
      },
      onEmit: {
        Picked: ({ value: picked }) =>
          EditorMessage.ChangedValue({
            id,
            value: toValue(picked),
            isFinal: false,
          }),
      },
    },
    items.map((item) => ({ value: item.value, label: item.label })),
  );
};

const sheetValueEditor = (
  context: EditorContext,
  draft: Draft,
  operator: OperatorValue,
): View.Input<EditorMessage> => {
  const { h, config, isDisabled } = context;
  const { id, value } = draft;
  const label = findField(config, draft.field)?.label ?? draft.field;
  if (operator.type === "enum")
    return choiceRows(context, draft, label, operator.values, (picked) => ({
      type: "enum",
      value: picked,
    }));
  if (operator.type === "date_relative")
    return choiceRows(
      context,
      draft,
      label,
      relativeDateOptions(operator),
      (picked) => ({ type: "date_relative", value: picked }),
    );
  if (operator.type === "enum_list")
    return CheckboxList(
      h,
      {
        ...valueField(draft),
        label,
        props: {
          value: value?.type === "enum_list" ? value.value : [],
          disabled: isDisabled,
        },
        onEmit: {
          Updated: ({ value: picked }) =>
            EditorMessage.ChangedValue({
              id,
              value:
                picked.length === 0
                  ? null
                  : { type: "enum_list", value: picked },
              isFinal: false,
            }),
        },
      },
      operator.values.map((item) => ({ value: item.value, label: item.label })),
    );
  if (operator.type === "nested")
    return withStyleX(elementOf(h, "div"), sheetStyles.nested).children(
      nestedEditor(context, draft),
    );
  return (
    hasControl(context, operator) &&
    withStyleX(elementOf(h, "div"), sheetStyles.input).children(
      valueEditor(context, draft, operator),
    )
  );
};

const sheetEditor = (
  context: EditorContext,
  draft: Draft,
  form: ElementOf<EditorMessage, "form">,
  saveButtonLabel: string,
) => {
  const { h, config, isDisabled } = context;
  const field = findField(config, draft.field);
  const operators = field?.operators ?? [];
  const operator = operatorOf(config, draft)?.value;
  const hasOperators = operators.length > 1;
  const section = () =>
    withStyleX(elementOf(h, "div"), [hasOperators && sheetStyles.section]);
  const editor = operator && sheetValueEditor(context, draft, operator);
  return withStyleX(form, sheetStyles.form).children(
    withStyleX(elementOf(h, "div"), [
      sheetStyles.body,
      containerPaddingInlineVarStyles[4],
    ]).children(
      hasOperators &&
        section().children(
          RadioList(
            h,
            {
              key: "operator",
              label: "Operator",
              isLabelHidden: true,
              props: { value: draft.operator ?? null, disabled: isDisabled },
              onEmit: {
                Picked: ({ value }) =>
                  EditorMessage.PickedOperator({ id: ROOT, operator: value }),
              },
            },
            operators.map(({ key, label }) => ({
              value: key,
              label: `${field?.label ?? ""} ${label}`,
            })),
          ),
        ),
      isRenderable(editor) && section().key(valueKey(draft)).children(editor),
    ),
    withStyleX(elementOf(h, "div"), sheetStyles.footer).children(
      Button(h, {
        label: "Cancel",
        variant: "secondary",
        size: "lg",
        xstyle: sheetStyles.action,
        onPress: EditorMessage.PressedCancel(),
      }),
      Button(h, {
        label: saveButtonLabel,
        variant: "primary",
        size: "lg",
        xstyle: sheetStyles.action,
        props: {
          type: "submit",
          disabled: isDisabled || filterOf(config, draft) === undefined,
        },
      }),
    ),
  );
};

const HeldEditor = Html.component({
  name: "AstryxPowerSearchFilterEditor",
  props: Schema.Struct({
    config: PowerSearchConfigProp,
    filter: PartialFilter,
    mode: Schema.Literals(["create", "edit"]),
    saveButtonLabel: Schema.String,
    isReadOnly: Schema.Boolean,
    timezoneID: Schema.optional(Schema.String),
    maxOperatorMenuItems: Schema.Number,
    openingQuery: Schema.optional(Schema.String),
    isSheet: Schema.Boolean,
  }),
  model: Schema.Struct({
    draft: DraftSchema,
    nextId: Schema.Number,
    now: Schema.Option(Schema.DateTimeUtc),
  }),
  message: EditorMessage,
  events: EditorEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    ...draftsOf(props.filter, props.openingQuery ?? ""),
    now: Option.none(),
  }),
  update: ($, message) => {
    const { model } = $;
    const { config, timezoneID, isSheet } = $.props;
    const { draft } = model;
    const edit = (id: number, update: (edited: Draft) => Draft) =>
      $.set({ ...model, draft: updateDraft(draft, id, update) });
    const save = (edited: Draft) => {
      const filter = filterOf(config, edited);
      const next = $.set({ ...model, draft: edited });
      return filter === undefined
        ? next
        : next.emit(EditorEvents.Saved({ filter }));
    };
    /** Saves an operator that takes no value from the choice itself. */
    const choose = (id: number, update: (edited: Draft) => Draft) => {
      const edited = updateDraft(draft, id, update);
      return !isSheet &&
        id === ROOT &&
        valueKey(edited) !== valueKey(draft) &&
        operatorOf(config, edited)?.value.type === "empty"
        ? save(edited)
        : $.set({ ...model, draft: edited });
    };
    return EditorMessage.match(message, {
      ReadClock: ({ now }) => $.set({ ...model, now: Option.some(now) }),
      PickedField: ({ id, field }) =>
        choose(id, () =>
          emptyDraft(
            id,
            field,
            defaultOperatorOf(findField(config, field))?.key,
          ),
        ),
      PickedOperator: ({ id, operator }) =>
        choose(id, (edited) => {
          const next = { ...edited, operator };
          return operatorOf(config, next)?.value.type ===
            operatorOf(config, edited)?.value.type
            ? next
            : emptyDraft(id, edited.field, operator);
        }),
      ChangedValue: ({ id, value, isFinal }) => {
        const change = (edited: Draft) => ({
          ...edited,
          value: value ?? undefined,
          day: null,
          time: null,
        });
        return isFinal && !isSheet && id === ROOT && value !== null
          ? save(change(draft))
          : edit(id, change);
      },
      PickedDay: ({ id, day }) =>
        edit(id, (edited) => withParts(edited, timezoneID, { day })),
      PickedTime: ({ id, time }) =>
        edit(id, (edited) => withParts(edited, timezoneID, { time })),
      TypedQuery: ({ id, query }) => {
        const drafts = (from: Draft): readonly Draft[] => [
          from,
          ...from.children.flatMap(drafts),
        ];
        const edited = drafts(draft).find((other) => other.id === id);
        const next = edit(id, (other) => ({ ...other, query }));
        return edited?.operator === undefined
          ? next
          : next.emit(
              EditorEvents.Searched({
                field: edited.field,
                operator: edited.operator,
                query,
              }),
            );
      },
      PressedAdd: ({ id }) => {
        const [field] = config.fields;
        if (field === undefined) return model;
        const added = emptyDraft(
          model.nextId,
          field.key,
          defaultOperatorOf(field)?.key,
        );
        return $.set({
          ...model,
          nextId: model.nextId + 1,
          draft: updateDraft(draft, id, (parent) => ({
            ...parent,
            children: [...parent.children, added],
          })),
        });
      },
      PressedRemove: ({ id }) =>
        $.set({ ...model, draft: removeDraft(draft, id) }),
      SubmittedEditor: () => save(draft),
      PressedDelete: () => $.emit(EditorEvents.Saved({ filter: null })),
      PressedCancel: () => $.emit(EditorEvents.Cancelled()),
    });
  },
  subscriptions: ({ model }) =>
    Option.isNone(model.now)
      ? [
          Subscription.make(
            "clock",
            Stream.fromEffect(
              Effect.map(DateTime.now, (now) =>
                EditorMessage.ReadClock({ now }),
              ),
            ),
          ),
        ]
      : [],
  view: (h, { draft, now }) => {
    const { config, filter, isReadOnly, openingQuery } = h.props;
    const context: EditorContext = {
      h,
      config,
      isDisabled: isReadOnly,
      timezoneID: h.props.timezoneID,
      now: Option.getOrElse(now, () => DateTime.makeUnsafe(0)),
      isClockRead: Option.isSome(now),
      limit: h.props.maxOperatorMenuItems,
      isSheet: h.props.isSheet,
      openingQuery:
        draft.field === filter.field && draft.operator === filter.operator
          ? openingQuery
          : undefined,
    };
    const type = operatorOf(config, draft)?.value.type;
    return KitForm.Form(h, {
      onEmit: () => EditorMessage.SubmittedEditor(),
      view: (form) =>
        h.props.isSheet
          ? sheetEditor(
              context,
              draft,
              form.root(h.form),
              h.props.saveButtonLabel,
            )
          : withStyleX(form.root(h.form), styles.container).children(
              withStyleX(elementOf(h, "div"), styles.content).children(
                type === "nested"
                  ? VStack(h, { gap: 2 }).children(
                      HStack(h, { gap: 2 }).children(
                        withStyleX(
                          elementOf(h, "div"),
                          styles.fieldSelector,
                        ).children(fieldSelector(context, draft)),
                      ),
                      nestedEditor(context, draft),
                    )
                  : flatEditor(context, draft),
              ),
              type !== "empty" &&
                withStyleX(elementOf(h, "div"), styles.footer).children(
                  HStack(h, { gap: 2, hAlign: "between" }).children(
                    h.props.mode === "edit" && !isReadOnly
                      ? Button(h, {
                          label: "Delete",
                          variant: "ghost",
                          size: "sm",
                          onPress: EditorMessage.PressedDelete(),
                        })
                      : elementOf(h, "div"),
                    HStack(h, { gap: 2 }).children(
                      Button(h, {
                        label: "Cancel",
                        variant: "ghost",
                        size: "sm",
                        onPress: EditorMessage.PressedCancel(),
                      }),
                      Button(h, {
                        label: h.props.saveButtonLabel,
                        variant: "primary",
                        size: "sm",
                        props: {
                          type: "submit",
                          disabled: filterOf(config, draft) === undefined,
                        },
                      }),
                    ),
                  ),
                ),
            ),
    });
  },
});

/** The editor `PowerSearch` shows for a filter, for a `components` override. */
export const PowerSearchFilterEditor = <M>(
  h: Html.H<M>,
  options: PowerSearchFilterEditorOptions<M>,
) =>
  HeldEditor(h, {
    key: options.key,
    props: {
      config: options.config,
      filter: options.filter,
      mode: options.mode,
      saveButtonLabel: options.saveButtonLabel ?? "Apply",
      isReadOnly: options.isReadOnly === true,
      timezoneID: options.timezoneID,
      maxOperatorMenuItems: options.maxOperatorMenuItems ?? 10,
      openingQuery: options.openingQuery,
      isSheet: options.presentation === "bottom-sheet",
    },
    onEmit: {
      Saved: ({ filter }) => options.onSave(filter),
      Cancelled: () => options.onCancel(),
      Searched: ({ field, operator, query }) =>
        options.onSearch?.({ field, operator, query }),
    },
  });
