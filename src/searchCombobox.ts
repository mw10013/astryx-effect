/**
 * What `Typeahead`, `Tokenizer` and `CommandPalette` share: the kit's
 * `Combobox`, whose open state and text the port holds, and a search the app
 * answers.
 *
 * Without `search`, the kit filters `items`. With it, the list shows what the
 * app answers:
 *
 * - `Queried` carries the text and an `id`: at once when the list opens or its
 *   text is emptied, and `debounceMs` after the last key otherwise.
 * - The app sets `search.answer` with that `id`. An answer to any other
 *   question changes nothing, so the app can store each as it comes.
 * - Until it comes, the last answer's rows stay and can't be picked. After
 *   `SLOW` the field is busy, and an empty list says so.
 */

import * as Effect from "effect/Effect";
import * as Predicate from "effect/Predicate";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

import type { Glyph } from "./glyph.ts";
import type { IconName, NamespacedIconName } from "./icons.ts";
import { LOCALE } from "./locale.ts";

/** A glyph, or a registered name. */
export const SearchIcon = Schema.declare(
  (value): value is Glyph | IconName | NamespacedIconName =>
    Predicate.isString(value) || Predicate.hasProperty(value, "nodes"),
);

/** The kit's item, and what a row draws beside its label. */
export const SearchItem = Schema.Struct({
  ...KitCombobox.ComboboxItem.fields,
  /** A glyph, or a registered name, before the label. */
  icon: Schema.optional(SearchIcon),
  /** A second line under the label. */
  description: Schema.optional(Schema.String),
  /** Keys after the label, as `Kbd`'s `keys`; only `CommandPalette` draws it. */
  shortcut: Schema.optional(Schema.String),
});
export type SearchItem = typeof SearchItem.Type;

/** What the app found for the `Queried` with this `id`, or why it couldn't. */
export const SearchAnswer = Schema.Union([
  Schema.Struct({
    id: Schema.Number,
    items: Schema.Array(SearchItem),
    /** More items follow under the same `id`; these can be picked already. */
    isLoading: Schema.optional(Schema.Boolean),
  }),
  Schema.Struct({
    id: Schema.Number,
    /** Drawn, and spoken, in place of the items. */
    error: Schema.String,
  }),
]);
export type SearchAnswer = typeof SearchAnswer.Type;

/** Turns on a search the app answers. */
export const Search = Schema.Struct({
  /** The wait after the last key before `Queried`; 150 by default. */
  debounceMs: Schema.optional(Schema.Number),
  answer: Schema.optional(SearchAnswer),
});
export type Search = typeof Search.Type;

const DEBOUNCE_MS = 150;
const SLOW = "150 millis";

const {
  open: _open,
  inputValue: _inputValue,
  items: _items,
  ...comboboxFields
} = KitCombobox.ComboboxProps.fields;

/** The kit's `ComboboxProps` without `open` and `inputValue`, with `search`. */
export const searchPropsFields = {
  ...comboboxFields,
  /**
   * The items the kit filters, or with `search` the picked ones, which give
   * the picks their labels once an answer no longer holds them.
   */
  items: Schema.Array(SearchItem),
  search: Schema.optional(Search),
};

const Pick = {
  value: KitCombobox.ComboboxValue,
  reason: KitCombobox.ComboboxChangeReason,
};
const Text = {
  inputValue: Schema.String,
  reason: KitCombobox.ComboboxChangeReason,
};
const Question = { id: Schema.Number, query: Schema.String };

export const SearchEvents = UiSchema.TaggedEnum({
  /** The kit's. */
  Picked: Pick,
  /** The kit's: the text changed. */
  RequestedInputValue: Text,
  /** The list opened or closed. */
  ChangedOpen: { open: Schema.Boolean },
  /** With `search`: asks for what matches `query`. */
  Queried: Question,
});
export type SearchEvent = typeof SearchEvents.Type;

type EventOf<Tag extends SearchEvent["_tag"]> = Extract<
  SearchEvent,
  { readonly _tag: Tag }
>;

/** A field's `onEmit`: a callback, or a handler for each event it wants. */
export type SearchOnEmit<M> =
  | ((event: SearchEvent) => M | undefined)
  | {
      readonly Picked: (event: EventOf<"Picked">) => M | undefined;
      readonly RequestedInputValue?:
        | ((event: EventOf<"RequestedInputValue">) => M | undefined)
        | undefined;
      readonly ChangedOpen?:
        | ((event: EventOf<"ChangedOpen">) => M | undefined)
        | undefined;
      readonly Queried?:
        | ((event: EventOf<"Queried">) => M | undefined)
        | undefined;
    };

export const everySearchEvent = <M>(onEmit: SearchOnEmit<M> | undefined) =>
  onEmit === undefined || typeof onEmit === "function"
    ? onEmit
    : {
        Picked: onEmit.Picked,
        RequestedInputValue: onEmit.RequestedInputValue ?? (() => undefined),
        ChangedOpen: onEmit.ChangedOpen ?? (() => undefined),
        Queried: onEmit.Queried ?? (() => undefined),
      };

const SearchMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: Pick,
  RequestedInputValue: Text,
  Asked: Question,
  WaitedForAnswer: { id: Schema.Number },
  ChangedAnswer: {},
});

/** Shared by every field, so a late answer to one that is gone fits no other. */
const lastId = Ref.makeUnsafe(0);

const Ask = Command.make(
  "AstryxSearch.Ask",
  {
    args: {
      query: Schema.String,
      delay: Schema.Number,
      after: Schema.Number,
    },
    mode: "switch",
  },
  ({ query, delay, after }) =>
    Effect.sleep(delay).pipe(
      Effect.andThen(
        Ref.updateAndGet(lastId, (last) => Math.max(last, after) + 1),
      ),
      Effect.map((id) => SearchMessage.Asked({ id, query })),
    ),
);

const WaitForAnswer = Command.make(
  "AstryxSearch.WaitForAnswer",
  { args: { id: Schema.Number }, mode: "switch" },
  ({ id }) =>
    Effect.as(Effect.sleep(SLOW), SearchMessage.WaitedForAnswer({ id })),
);

const SearchState = Schema.Struct({
  /** The query that waits for `Ask`. */
  unsent: Schema.NullOr(Schema.String),
  asked: Schema.NullOr(Schema.Struct(Question)),
  /** The last answer taken since the list opened. */
  answer: Schema.NullOr(SearchAnswer),
  isSlow: Schema.Boolean,
});
type SearchState = typeof SearchState.Type;

const idle: SearchState = {
  unsent: null,
  asked: null,
  answer: null,
  isSlow: false,
};

const isAnswered = ({ asked, answer }: SearchState) =>
  answer !== null &&
  answer.id === asked?.id &&
  !("items" in answer && answer.isLoading === true);

const isWaitingFor = (state: SearchState) =>
  state.unsent !== null || !isAnswered(state);

/** Takes `answer` when it is to the last question and says something. */
export const takeAnswer = (
  state: SearchState,
  answer: SearchAnswer | undefined,
): SearchState => {
  if (
    answer === undefined ||
    answer.id !== state.asked?.id ||
    ("items" in answer &&
      answer.isLoading === true &&
      answer.items.length === 0)
  )
    return state;
  const next = { ...state, answer };
  return { ...next, isSlow: state.isSlow && !isAnswered(next) };
};

/** What an empty list means: `blank` while there is nothing to say. */
export type SearchNote = "blank" | "searching" | "failed" | "untyped" | "none";

export interface SearchResults {
  readonly rows: readonly SearchItem[];
  /** The rows are from an earlier question. */
  readonly isStale: boolean;
  /** Still waiting after `SLOW`. */
  readonly isBusy: boolean;
  readonly note: SearchNote;
  readonly error: string | undefined;
}

const folded = (text: string) => text.trim().toLocaleLowerCase(LOCALE);

/** The answer's rows, with those that fit `optimisticQuery` alone while it waits. */
export const resultsOf = (
  state: SearchState,
  optimisticQuery: string | undefined,
): SearchResults => {
  const { answer, asked, isSlow } = state;
  const isWaiting = isWaitingFor(state);
  const isStale = state.unsent !== null || answer?.id !== asked?.id;
  const error = answer !== null && "error" in answer ? answer.error : undefined;
  const items = answer !== null && "items" in answer ? answer.items : [];
  const rows =
    isStale && optimisticQuery !== undefined
      ? items.filter(({ label }) =>
          folded(label).includes(folded(optimisticQuery)),
        )
      : items;
  return {
    rows,
    isStale: isStale && optimisticQuery === undefined,
    isBusy: isWaiting && isSlow,
    note: isWaiting
      ? isSlow
        ? "searching"
        : "blank"
      : error === undefined
        ? asked?.query === ""
          ? "untyped"
          : "none"
        : "failed",
    error,
  };
};

/**
 * Each group where its first item is, which the kit needs, with the ungrouped
 * items first or last.
 */
export const inGroupOrder = <
  Item extends { readonly group?: string | undefined },
>(
  items: readonly Item[],
  ungrouped: "first" | "last",
): readonly Item[] => {
  const groups = Map.groupBy(items, ({ group }) => group);
  const loose = groups.get(undefined) ?? [];
  groups.delete(undefined);
  const grouped = [...groups.values()].flat();
  return ungrouped === "first"
    ? [...loose, ...grouped]
    : [...grouped, ...loose];
};

const kitItem = ({
  icon: _icon,
  description: _description,
  shortcut: _shortcut,
  ...item
}: SearchItem): KitCombobox.ComboboxItem => item;

/** The label of the one picked value, which the text shows while closed. */
export const pickedLabel = (props: {
  readonly items: readonly SearchItem[];
  readonly value?: KitCombobox.ComboboxValue | undefined;
}): string =>
  typeof props.value === "string"
    ? (props.items.find(({ value }) => value === props.value)?.label ?? "")
    : "";

const SearchProps = Schema.Struct({
  ...searchPropsFields,
  openingQuery: Schema.optional(Schema.String),
  isDefaultOpen: Schema.optional(Schema.Boolean),
  ungrouped: Schema.Literals(["first", "last"]),
});

export const SearchCombobox = Html.component({
  name: "AstryxSearchCombobox",
  props: SearchProps,
  model: Schema.Struct({
    ...SearchState.fields,
    open: Schema.Boolean,
    inputValue: Schema.String,
  }),
  message: SearchMessage,
  events: SearchEvents,
  restore: false,
}).make({
  init: ($) => {
    const { props } = $;
    const open = props.isDefaultOpen === true;
    const query = props.openingQuery ?? "";
    const isAsking =
      props.search !== undefined && (open || props.inline === true);
    const step = $.set({
      ...idle,
      open,
      inputValue: props.openingQuery ?? pickedLabel(props),
      unsent: isAsking ? query : null,
    });
    return isAsking
      ? step.run(
          Ask.make({ query, delay: 0, after: props.search?.answer?.id ?? 0 }),
        )
      : step;
  },
  onPropsChange: ({ search }) =>
    search === undefined ? undefined : SearchMessage.ChangedAnswer(),
  update: {
    RequestedOpen: ($) => {
      const { model, props } = $;
      if (model.open || props.inline === true) return model;
      const opened = SearchEvents.ChangedOpen({ open: true });
      if (props.search === undefined || model.unsent !== null)
        return $.evolve({ ...idle, unsent: model.unsent, open: true }).emit(
          opened,
        );
      const query =
        model.inputValue === pickedLabel(props) ? "" : model.inputValue;
      return $.evolve({ ...idle, unsent: query, open: true })
        .emit(opened)
        .run(
          Ask.make({ query, delay: 0, after: props.search.answer?.id ?? 0 }),
        );
    },
    RequestedClose: ($) =>
      $.model.open
        ? $.evolve({ open: false, unsent: null }).emit(
            SearchEvents.ChangedOpen({ open: false }),
          )
        : $.model,
    Picked: ($, { value, reason }) =>
      $.emit(SearchEvents.Picked({ value, reason })),
    RequestedInputValue: ($, { inputValue, reason }) => {
      const { model, props } = $;
      const next = $.evolve({ inputValue }).emit(
        SearchEvents.RequestedInputValue({ inputValue, reason }),
      );
      const isListed = model.open || props.inline === true;
      const isQuery =
        reason === "input-change" ||
        (isListed && (reason === "clear-press" || reason === "input-clear"));
      if (props.search === undefined || !isQuery) return next;
      if (
        isListed &&
        inputValue === model.asked?.query &&
        !(model.answer !== null && "error" in model.answer)
      )
        return next.evolve({ unsent: null });
      return next.evolve({ unsent: inputValue }).run(
        Ask.make({
          query: inputValue,
          delay:
            inputValue === "" ? 0 : (props.search.debounceMs ?? DEBOUNCE_MS),
          after: props.search.answer?.id ?? 0,
        }),
      );
    },
    Asked: ($, { id, query }) => {
      const { model, props } = $;
      if (model.unsent !== query) return model;
      const next = $.evolve({ unsent: null });
      return model.open || props.inline === true
        ? next
            .evolve({ asked: { id, query } })
            .emit(SearchEvents.Queried({ id, query }))
            .run(WaitForAnswer.make({ id }))
        : next;
    },
    WaitedForAnswer: ($, { id }) =>
      $.model.asked?.id === id && !isAnswered($.model)
        ? $.evolve({ isSlow: true })
        : $.model,
    ChangedAnswer: ($) => ({
      ...$.model,
      ...takeAnswer($.model, $.props.search?.answer),
    }),
  },
  parts: (p, model) => {
    const {
      items,
      search,
      ungrouped,
      openingQuery: _openingQuery,
      isDefaultOpen: _isDefaultOpen,
      ...props
    } = p.props;
    const results: SearchResults =
      search === undefined
        ? {
            rows: items,
            isStale: false,
            isBusy: false,
            note: model.inputValue === "" ? "untyped" : "none",
            error: undefined,
          }
        : resultsOf(
            model,
            props.inline === true ? model.inputValue : undefined,
          );
    const shown = inGroupOrder(
      search === undefined ? results.rows : results.rows.slice(0, props.limit),
      ungrouped,
    );
    const values = new Set(shown.map(({ value }) => value));
    const listed =
      search === undefined
        ? { items: shown.map(kitItem) }
        : {
            filter: "none" as const,
            limit: shown.length,
            items: [
              ...shown.map((item) => ({
                ...kitItem(item),
                disabled: results.isStale || item.disabled,
              })),
              ...items.filter(({ value }) => !values.has(value)).map(kitItem),
            ],
          };
    return p.child(KitCombobox.Combobox, {
      props: {
        locale: LOCALE,
        ...props,
        ...listed,
        open: model.open,
        inputValue: model.inputValue,
      },
      onEmit: {
        RequestedOpen: () => SearchMessage.RequestedOpen(),
        RequestedClose: () => SearchMessage.RequestedClose(),
        Picked: ({ value, reason }) => SearchMessage.Picked({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          SearchMessage.RequestedInputValue({ inputValue, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => ({
        ...combobox,
        listed: shown,
        query: model.inputValue,
        isBusy: results.isBusy,
        isStale: results.isStale,
        note: results.note,
        error: results.error,
        isAppSearch: search !== undefined,
      }),
    });
  },
});
