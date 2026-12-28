// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What `PowerSearch`'s list offers for a typed text, after Astryx 0.7.35
 * `PowerSearch/usePowerSearchSource.ts` and `valueOnlyMatches.ts`: fields,
 * fields with an operator, and complete filters.
 */

import {
  defaultOperatorOf,
  type EnumItem,
  type FilterValue,
  type PowerSearchConfig,
  type PowerSearchField,
  type PowerSearchItem,
  type PowerSearchOperator,
  type SearchSource,
} from "./powerSearchConfig.ts";

/** A row of the list. Picking one adds its filter, or opens its editor. */
export interface Suggestion {
  readonly id: string;
  readonly label: string;
  readonly field: PowerSearchField;
  readonly operator: PowerSearchOperator | undefined;
  /** The complete filter's value; without one, the row opens the editor. */
  readonly value?: FilterValue | undefined;
  /** The heading the row lists under. */
  readonly group?: string | undefined;
  /** The text the editor opens with. */
  readonly openingQuery?: string | undefined;
}

export interface SuggestionLimits {
  /** The rows a typed text offers, those of a value alone aside. */
  readonly maxSearchResults: number;
  /** The rows each operator's own items add. */
  readonly maxOperatorMenuItems: number;
}

/** The fields listed before anything is typed, at most. */
const MAX_BROWSED_FIELDS = 1000;
/** The shortest text that a field without a minimum answers as a value. */
const MIN_VALUE_ONLY_LENGTH = 2;
/** A field's rows for a value alone, before its "More" row. */
const VALUE_ONLY_ROWS = 3;

/** Lowercase and without accents, so either way of typing finds it. */
const fold = (text: string): string =>
  text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();

export const searchItems = (
  source: SearchSource | undefined,
  query: string,
): readonly PowerSearchItem[] => {
  if (source === undefined) return [];
  const text = fold(query.trim());
  return source.filter === "none" || text === ""
    ? source.items
    : source.items.filter(({ label }) => fold(label).includes(text));
};

const inGroups = (rows: readonly Suggestion[]): readonly Suggestion[] => {
  const groups = Map.groupBy(rows, ({ group }) => group);
  const ungrouped = groups.get(undefined) ?? [];
  groups.delete(undefined);
  return [ungrouped, ...groups.values()].flat();
};

const browse = (config: PowerSearchConfig): readonly Suggestion[] =>
  inGroups(
    config.fields.map((field) => ({
      id: field.key,
      label: field.label,
      field,
      operator: defaultOperatorOf(field),
      group: field.group,
    })),
  ).slice(0, MAX_BROWSED_FIELDS);

const isLongEnough = (field: PowerSearchField, text: string) =>
  text.length >= (field.typeaheadMinQueryLength ?? 0);

const namedBy = (
  field: PowerSearchField,
  text: string,
): readonly Suggestion[] => {
  if (!isLongEnough(field, text)) return [];
  const isFieldNamed = [field.label, ...(field.typeaheadAliases ?? [])].some(
    (name) => name.toLowerCase().includes(text),
  );
  return [
    ...(isFieldNamed
      ? [
          {
            id: field.key,
            label: field.label,
            field,
            operator: defaultOperatorOf(field),
          },
        ]
      : []),
    ...field.operators.flatMap((operator) => {
      const label = `${field.label} ${operator.label}`;
      return label.toLowerCase().includes(text)
        ? [{ id: `${field.key}:${operator.key}`, label, field, operator }]
        : [];
    }),
  ];
};

const enumValue = (
  operator: PowerSearchOperator,
  { value }: EnumItem,
): FilterValue =>
  operator.value.type === "enum_list"
    ? { type: "enum_list", value: [value] }
    : { type: "enum", value };

const textValue = (operator: PowerSearchOperator, text: string): FilterValue =>
  operator.value.type === "string_list"
    ? { type: "string_list", value: [text] }
    : { type: "string", value: text };

const completed = (
  field: PowerSearchField,
  operator: PowerSearchOperator,
  text: string,
): readonly Suggestion[] => {
  const row = (shown: string, label: string, value: FilterValue) => ({
    id: `${field.key}:${operator.key}:value:${shown}`,
    label: `${field.label} ${operator.label} ${label}`,
    field,
    operator,
    value,
  });
  const { value } = operator;
  if (value.type === "string" || value.type === "string_list")
    return [row(text, `"${text}"`, textValue(operator, text))];
  if (value.type !== "enum" && value.type !== "enum_list") return [];
  return value.values
    .filter(({ label }) => label.toLowerCase().includes(text.toLowerCase()))
    .map((item) => row(item.label, item.label, enumValue(operator, item)));
};

/** `title foobar` and `title contains foobar` as complete filters. */
const completedBy = (
  field: PowerSearchField,
  query: string,
): readonly Suggestion[] => {
  if (field.isValueMatchAllowed === false) return [];
  const lower = query.toLowerCase();
  const restAfter = (prefix: string) =>
    lower.startsWith(`${prefix.toLowerCase()} `)
      ? query.slice(prefix.length + 1)
      : "";
  const exact = field.operators.flatMap((operator) => {
    const text = restAfter(`${field.label} ${operator.label}`);
    return text === "" ? [] : completed(field, operator, text);
  });
  if (exact.length > 0) return exact;
  const text = restAfter(field.label);
  return text === "" ||
    field.operators.some(({ label }) =>
      label.toLowerCase().startsWith(text.toLowerCase()),
    )
    ? []
    : field.operators.flatMap((operator) => completed(field, operator, text));
};

/** The whole label first, then a label it starts, then a word it starts. */
const matchingChoices = (
  values: readonly EnumItem[],
  text: string,
): readonly EnumItem[] => {
  const folded = fold(text);
  const rankOf = ({ label: raw }: EnumItem) => {
    const label = fold(raw.trim());
    if (label === folded) return 0;
    if (label.startsWith(folded)) return 1;
    return label
      .split(/(?<=[\s\p{P}])/u)
      .some((_, index, words) => words.slice(index).join("").startsWith(folded))
      ? 2
      : 3;
  };
  const ranks = Map.groupBy(values, rankOf);
  return ([0, 1, 2] as const).flatMap((rank) => ranks.get(rank) ?? []);
};

const itemValue = (
  operator: PowerSearchOperator,
  item: PowerSearchItem,
): FilterValue =>
  operator.value.type === "entity_list"
    ? { type: "entity_list", value: [item] }
    : textValue(operator, item.label);

/** One operator's complete filters for a value typed alone. */
const valueOnlyRows = (
  field: PowerSearchField,
  operator: PowerSearchOperator,
  query: string,
  limit: number,
): readonly Suggestion[] => {
  const row = (id: string, label: string, value: FilterValue) => ({
    id: `value-only:${field.key}:${operator.key}:${id}`,
    label: `${field.label} ${operator.label} ${label}`,
    field,
    operator,
    value,
  });
  const { value } = operator;
  if (value.type === "enum" || value.type === "enum_list")
    return matchingChoices(value.values, query.trim()).map((item) =>
      row(`value:${item.value}`, item.label, enumValue(operator, item)),
    );
  if (
    value.type !== "string" &&
    value.type !== "string_list" &&
    value.type !== "entity_list"
  )
    return [];
  const isTextTaken =
    value.type !== "entity_list" &&
    (value.searchSource === undefined ||
      value.isArbitraryStringAllowed === true);
  return [
    ...(isTextTaken
      ? [row("text", `"${query}"`, textValue(operator, query))]
      : []),
    ...searchItems(value.searchSource, query)
      .slice(0, limit)
      .map((item) =>
        row(`item:${item.id}`, item.label, itemValue(operator, item)),
      ),
  ];
};

const hasSource = ({ value }: PowerSearchOperator) =>
  (value.type === "string" ||
    value.type === "string_list" ||
    value.type === "entity_list") &&
  value.searchSource !== undefined;

const valueOnlyBy = (
  field: PowerSearchField,
  operators: readonly PowerSearchOperator[],
  query: string,
  limit: number,
): readonly Suggestion[] => {
  const rows = operators.flatMap((operator) =>
    valueOnlyRows(field, operator, query, limit),
  );
  const hidden = rows[VALUE_ONLY_ROWS];
  if (hidden === undefined) return rows;
  const text = query.trim();
  return [
    ...rows.slice(0, VALUE_ONLY_ROWS),
    {
      id: `value-only:${field.key}:more`,
      label: `More ${field.label} matching '${text}'`,
      field,
      operator: hidden.operator,
      openingQuery: text,
    },
  ];
};

/** The complete filters a value typed alone offers, fields with items last. */
const valueOnly = (
  config: PowerSearchConfig,
  query: string,
  contentOperator: PowerSearchOperator | undefined,
  limit: number,
): readonly Suggestion[] => {
  const text = query.trim();
  const lower = text.toLowerCase();
  const startsWithField = config.fields.some(({ label }) =>
    `${lower} `.startsWith(`${label.toLowerCase()} `),
  );
  if (startsWithField) return [];
  const answers = config.fields
    .filter(
      (field) =>
        field.isValueMatchAllowed !== false &&
        text.length >= (field.typeaheadMinQueryLength ?? MIN_VALUE_ONLY_LENGTH),
    )
    .map((field) => ({
      field,
      operators: field.operators.filter(
        (operator) =>
          operator.isValueOnlyMatchAllowed === true &&
          operator !== contentOperator,
      ),
    }));
  const searches = ({ operators }: (typeof answers)[number]) =>
    operators.some(hasSource);
  return [
    ...answers.filter((answer) => !searches(answer)),
    ...answers.filter(searches),
  ].flatMap(({ field, operators }) =>
    valueOnlyBy(field, operators, query, limit),
  );
};

/**
 * The rows for a typed text, or every field when nothing is typed. With the
 * config's `contentSearchFieldKey`, the text itself comes first.
 */
export const suggestionsOf = (
  config: PowerSearchConfig,
  query: string,
  { maxSearchResults, maxOperatorMenuItems }: SuggestionLimits,
): readonly Suggestion[] => {
  const lower = query.toLowerCase().trim();
  if (lower === "") return browse(config);
  const isNamed = config.fields.some((field) =>
    [
      field.label,
      ...field.operators.map(({ label }) => `${field.label} ${label}`),
    ].some((name) => name.toLowerCase() === lower),
  );
  const contentField = isNamed
    ? undefined
    : config.fields.find(({ key }) => key === config.contentSearchFieldKey);
  const contentOperator = defaultOperatorOf(contentField);
  const rows = [
    ...(contentField !== undefined && contentOperator !== undefined
      ? [
          {
            id: "content-search",
            label: `"${query}"`,
            field: contentField,
            operator: contentOperator,
            value: textValue(contentOperator, query),
          },
        ]
      : []),
    ...config.fields.flatMap((field) => namedBy(field, lower)),
    ...config.fields.flatMap((field) => completedBy(field, query.trimStart())),
  ];
  return [
    ...rows.slice(0, maxSearchResults),
    ...valueOnly(config, query, contentOperator, maxOperatorMenuItems),
  ];
};
