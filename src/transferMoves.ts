/** What a transfer list shows and what its actions make of the value. */

import * as Schema from "effect/Schema";
import * as UiSchema from "effect/ui/UiSchema";

export interface TransferItem {
  readonly value: string;
  readonly label: string;
  readonly group?: string | undefined;
  /** What a search reads besides the label and the group. */
  readonly description?: string | undefined;
  /** Kept on its side by every action. */
  readonly isTransferDisabled?: boolean | undefined;
}

export type TransferSide = "selected" | "available";

/** What the list did last, for a screen reader; `count` is how many options. */
export const TransferListNews = UiSchema.TaggedEnum({
  /** One option moved to the selected side, which then holds `count`. */
  Added: { label: Schema.String, count: Schema.Number },
  /** One option left the selected side, which then holds `count`. */
  Removed: { label: Schema.String, count: Schema.Number },
  AddedAll: { count: Schema.Number },
  Cleared: { count: Schema.Number },
  /** A search matched `count` options on both sides. */
  Found: { count: Schema.Number },
});
export type TransferListNews = typeof TransferListNews.Type;

export interface TransferGroup<A> {
  /** None for the options without a group, which come first. */
  readonly heading: string | undefined;
  readonly options: readonly A[];
}

export interface TransferPanels<A> {
  readonly selected: readonly A[];
  readonly available: readonly TransferGroup<A>[];
}

const matches = ({ label, description, group }: TransferItem, query: string) =>
  [label, description, group].some((part) =>
    part?.toLowerCase().includes(query),
  );

/** A query as the search reads it; an empty one matches everything. */
export const searchText = (query: string) => query.trim().toLowerCase();

export const found = <A extends TransferItem>(
  options: readonly A[],
  query: string,
): readonly A[] => {
  const text = searchText(query);
  return text === ""
    ? options
    : options.filter((option) => matches(option, text));
};

/** Each side's options that match `query`. A value with no option shows nowhere. */
export const transferPanels = <A extends TransferItem>(
  options: readonly A[],
  value: readonly string[],
  query: string,
): TransferPanels<A> => {
  const shown = found(options, query);
  const byValue = new Map(shown.map((option) => [option.value, option]));
  const selected = new Set(value);
  const groups = new Map<string | undefined, A[]>([[undefined, []]]);
  for (const option of shown) {
    if (selected.has(option.value)) continue;
    const heading = option.group === "" ? undefined : option.group;
    const group = groups.get(heading) ?? [];
    groups.set(heading, group);
    group.push(option);
  }
  return {
    selected: value.flatMap((item) => byValue.get(item) ?? []),
    available: [...groups]
      .map(([heading, items]) => ({ heading, options: items }))
      .filter((group) => group.options.length > 0),
  };
};

/** The options of one side that its actions can move, in the order shown. */
export const movable = <A extends TransferItem>(
  panels: TransferPanels<A>,
  side: TransferSide,
): readonly A[] =>
  (side === "selected"
    ? panels.selected
    : panels.available.flatMap(({ options }) => options)
  ).filter((option) => option.isTransferDisabled !== true);

/**
 * The value after the shown option at `from` moves to `to` among the shown
 * ones. A value with no option keeps its place.
 */
export const reordered = (
  value: readonly string[],
  shown: readonly string[],
  from: number,
  to: number,
): readonly string[] => {
  const order = [...shown];
  order.splice(to, 0, ...order.splice(from, 1));
  const isShown = new Set(shown);
  const next = order.values();
  return value.map((item) =>
    isShown.has(item) ? (next.next().value ?? item) : item,
  );
};

export const sameValues = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index]);

const counted = (count: number) =>
  `${String(count)} ${count === 1 ? "item" : "items"}`;

/** The English sentence for what the list did. */
export const transferNewsInEnglish = (news: TransferListNews): string =>
  TransferListNews.match(news, {
    Added: ({ label, count }) => `${label} added. ${counted(count)} selected.`,
    Removed: ({ label, count }) =>
      `${label} removed. ${counted(count)} selected.`,
    AddedAll: ({ count }) => `${counted(count)} added.`,
    Cleared: ({ count }) => `${counted(count)} removed.`,
    Found: ({ count }) =>
      count === 0 ? "No results" : `${counted(count)} found.`,
  });
