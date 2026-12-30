/**
 * What `Typeahead`, `Tokenizer` and `CommandPalette` share: the kit's
 * `Combobox`, whose open state and text the port holds, and a search the app
 * answers.
 *
 * Without `search`, the kit filters `items`. With it, the list shows what the
 * app answers:
 *
 * - `Queried` carries the text and an `id`: `debounceMs` after the last key,
 *   and at once when a press or an arrow key opens the list or the text is
 *   emptied.
 * - The app sets `search.answer` with that `id`. An answer to any other
 *   question changes nothing, so the app can store each as it comes.
 * - Until it comes, the last answer's rows stay but can't be picked;
 *   `CommandPalette` keeps those that fit the text, and they can. After `SLOW`
 *   the field is busy, and an empty list says so.
 * - Enter does nothing while the question waits, with no row to pick.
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
import {
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";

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
});
export type SearchItem = typeof SearchItem.Type;

/** The kit's item, and what a palette's row draws beside its label. */
export const CommandItem = Schema.Struct({
  ...KitCombobox.ComboboxItem.fields,
  /** A glyph, or a registered name, before the label. */
  icon: Schema.optional(SearchIcon),
  /** The command's own shortcut, drawn after the label, as `Kbd`'s `keys`. */
  shortcut: Schema.optional(Schema.String),
});

const ListedItem = Schema.Struct({
  ...SearchItem.fields,
  ...CommandItem.fields,
});
type ListedItem = typeof ListedItem.Type;

const answerWith = <Item extends Schema.Top>(item: Item) =>
  Schema.Union([
    Schema.Struct({
      id: Schema.Number,
      items: Schema.Array(item),
      /** More items follow under the same `id`; these can be picked already. */
      isLoading: Schema.optional(Schema.Boolean),
    }),
    Schema.Struct({
      id: Schema.Number,
      /** Drawn, and spoken, in place of the items. */
      error: Schema.String,
    }),
  ]);

const searchWith = <Answer extends Schema.Top>(answer: Answer) =>
  Schema.Struct({
    /** The wait after the last key before `Queried`; 150 by default. */
    debounceMs: Schema.optional(Schema.Number),
    answer: Schema.optional(answer),
  });

/** What the app found for the `Queried` with this `id`, or why it couldn't. */
export const SearchAnswer = answerWith(SearchItem);
export type SearchAnswer = typeof SearchAnswer.Type;

/** What the app found for the `Queried` with this `id`, or why it couldn't. */
export const CommandAnswer = answerWith(CommandItem);
const CommandSearch = searchWith(CommandAnswer);
export type CommandSearch = typeof CommandSearch.Type;

const ListedAnswer = answerWith(ListedItem);
type ListedAnswer = typeof ListedAnswer.Type;

const DEBOUNCE_MS = 150;
const SLOW = "150 millis";

const {
  open: _open,
  inputValue: _inputValue,
  items: _items,
  ...comboboxFields
} = KitCombobox.ComboboxProps.fields;

export const searchPropsFields = {
  ...comboboxFields,
  /**
   * The items the kit filters, or with `search` the picked ones, which give
   * the picks their labels once an answer no longer holds them.
   */
  items: Schema.Array(SearchItem),
  search: Schema.optional(searchWith(SearchAnswer)),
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
  RequestedClose: { reason: KitCombobox.ComboboxChangeReason },
  Picked: Pick,
  RequestedInputValue: Text,
  Asked: Question,
  WaitedForAnswer: { id: Schema.Number },
  PressedEnterWhileWaiting: {},
  ChangedProps: {},
});

/** Global, so no two fields ask with one `id`. */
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
  unsentQuery: Schema.NullOr(Schema.String),
  asked: Schema.NullOr(Schema.Struct(Question)),
  /** The last answer taken since the list opened, and what it answers. */
  answer: Schema.NullOr(ListedAnswer),
  answeredQuery: Schema.NullOr(Schema.String),
  isSlow: Schema.Boolean,
});
type SearchState = typeof SearchState.Type;

const idle: SearchState = {
  unsentQuery: null,
  asked: null,
  answer: null,
  answeredQuery: null,
  isSlow: false,
};

const isAnswered = ({ asked, answer }: SearchState) =>
  answer !== null &&
  answer.id === asked?.id &&
  !("items" in answer && answer.isLoading === true);

const isWaitingFor = (state: SearchState) =>
  state.unsentQuery !== null || !isAnswered(state);

/** Ignores an answer to another question, and a loading one with no items yet. */
export const takeAnswer = (
  state: SearchState,
  answer: ListedAnswer | undefined,
): SearchState => {
  if (
    answer === undefined ||
    state.asked === null ||
    answer.id !== state.asked.id ||
    ("items" in answer &&
      answer.isLoading === true &&
      answer.items.length === 0)
  )
    return state;
  const next = { ...state, answer, answeredQuery: state.asked.query };
  return { ...next, isSlow: state.isSlow && !isAnswered(next) };
};

export type SearchNote =
  | "blank"
  | "searching"
  | "failed"
  | "untyped"
  | "settled";

export interface SearchResults {
  readonly rows: readonly ListedItem[];
  readonly isHeldBack: boolean;
  readonly isBusy: boolean;
  readonly note: SearchNote;
  readonly error: string | undefined;
}

const folded = (text: string) => text.trim().toLocaleLowerCase(LOCALE);

const noteOf = (state: SearchState): SearchNote => {
  const { answer, answeredQuery, isSlow } = state;
  const isWaiting = isWaitingFor(state);
  if (isWaiting && isSlow) return "searching";
  if (answer === null) return "blank";
  if ("error" in answer) return "failed";
  if (isWaiting && answer.items.length > 0) return "blank";
  return answeredQuery === "" ? "untyped" : "settled";
};

/** With `optimisticQuery`, an older answer keeps only the rows that fit it. */
export const resultsOf = (
  state: SearchState,
  optimisticQuery: string | undefined,
): SearchResults => {
  const { answer, asked, isSlow } = state;
  const isOlder = state.unsentQuery !== null || answer?.id !== asked?.id;
  const error = answer !== null && "error" in answer ? answer.error : undefined;
  const items = answer !== null && "items" in answer ? answer.items : [];
  return {
    rows:
      optimisticQuery !== undefined &&
      (isOlder || optimisticQuery !== asked?.query)
        ? items.filter(({ label }) =>
            folded(label).includes(folded(optimisticQuery)),
          )
        : items,
    isHeldBack: isOlder && optimisticQuery === undefined,
    isBusy: isSlow && isWaitingFor(state),
    note: noteOf(state),
    error,
  };
};

/** The kit splits a group whose items aren't adjacent. */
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
}: ListedItem): KitCombobox.ComboboxItem => item;

/** Empty with no pick, or with `multiple`. */
export const pickedLabel = (props: {
  readonly items: readonly SearchItem[];
  readonly value?: KitCombobox.ComboboxValue | undefined;
}): string =>
  typeof props.value === "string"
    ? (props.items.find(({ value }) => value === props.value)?.label ?? "")
    : "";

const SearchProps = Schema.Struct({
  tracksPresentation: Schema.optional(Schema.Boolean),
  preserveOnEscape: Schema.optional(Schema.Boolean),
  ...searchPropsFields,
  items: Schema.Array(ListedItem),
  search: Schema.optional(searchWith(ListedAnswer)),
  /** The text a field shows with its list open from the start. */
  openingQuery: Schema.optional(Schema.String),
  /** With `inline`, whether what holds the list is open. */
  isShown: Schema.optional(Schema.Boolean),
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
  reads: { presentation: { provider: PresentationKey, optional: true } },
  events: SearchEvents,
  restore: false,
}).make({
  init: ($) => {
    const { props } = $;
    const isInline = props.inline === true;
    const { openingQuery } = props;
    const query = openingQuery ?? "";
    const open = isInline ? props.isShown === true : openingQuery !== undefined;
    const isAsking = props.search !== undefined && open;
    const step = $.set({
      ...idle,
      open,
      inputValue: isInline ? "" : (openingQuery ?? pickedLabel(props)),
      unsentQuery: isAsking ? query : null,
    });
    return isAsking
      ? step.run(
          Ask.make({ query, delay: 0, after: props.search?.answer?.id ?? 0 }),
        )
      : step;
  },
  onPropsChange: ({ search, inline }) =>
    search === undefined && inline !== true
      ? undefined
      : SearchMessage.ChangedProps(),
  update: {
    RequestedOpen: ($) => {
      const { model, props } = $;
      if (model.open || props.inline === true) return model;
      const event = SearchEvents.ChangedOpen({ open: true });
      const opened = props.tracksPresentation
        ? $.emit(event).send(PresentationKey, presentationOpenChanged(true))
        : $.emit(event);
      if (props.search === undefined || model.unsentQuery !== null)
        return opened.evolve({
          ...idle,
          unsentQuery: model.unsentQuery,
          open: true,
        });
      const query =
        model.inputValue === pickedLabel(props) ? "" : model.inputValue;
      return opened
        .evolve({ ...idle, unsentQuery: query, open: true })
        .run(
          Ask.make({ query, delay: 0, after: props.search.answer?.id ?? 0 }),
        );
    },
    RequestedClose: ($, { reason }) => {
      const { model, props } = $;
      // "none" is Enter, which would discard the text it asks about.
      const isEnterWaiting =
        reason === "none" && props.search !== undefined && isWaitingFor(model);
      if (!model.open || isEnterWaiting) return model;
      const closed = $.evolve({ open: false, unsentQuery: null });
      const isCleared = props.multiple === true && model.inputValue !== "";
      const next = (
        isCleared
          ? closed.evolve({ inputValue: "" }).emit(
              SearchEvents.RequestedInputValue({
                inputValue: "",
                reason: "input-clear",
              }),
            )
          : closed
      ).emit(SearchEvents.ChangedOpen({ open: false }));
      return props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(false))
        : next;
    },
    Picked: ($, { value, reason }) =>
      $.emit(SearchEvents.Picked({ value, reason })),
    RequestedInputValue: ($, { inputValue, reason }) => {
      const { model, props } = $;
      if (props.inline === true && reason === "item-press")
        return $.evolve({ unsentQuery: null });
      // The kit clears an open list's text just before it asks to close it.
      if (props.multiple === true && model.open && reason === "input-clear")
        return model;
      const next = $.evolve({ inputValue }).emit(
        SearchEvents.RequestedInputValue({ inputValue, reason }),
      );
      const isQuery =
        reason === "input-change" ||
        (model.open && (reason === "clear-press" || reason === "input-clear"));
      if (props.search === undefined || !isQuery) return next;
      if (
        model.open &&
        inputValue === model.asked?.query &&
        !(model.answer !== null && "error" in model.answer)
      )
        return next.evolve({ unsentQuery: null });
      return next.evolve({ unsentQuery: inputValue }).run(
        Ask.make({
          query: inputValue,
          delay:
            inputValue === "" ? 0 : (props.search.debounceMs ?? DEBOUNCE_MS),
          after: props.search.answer?.id ?? 0,
        }),
      );
    },
    Asked: ($, { id, query }) => {
      const { model } = $;
      if (model.unsentQuery !== query) return model;
      const next = $.evolve({ unsentQuery: null });
      return model.open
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
    PressedEnterWhileWaiting: ($) => $.model,
    ChangedProps: ($) => {
      const { model, props } = $;
      const { search } = props;
      const isShown = props.inline === true && props.isShown === true;
      if (props.inline !== true || isShown === model.open)
        return { ...model, ...takeAnswer(model, search?.answer) };
      if (!isShown) return { ...model, open: false, unsentQuery: null };
      const opened = $.evolve({ ...idle, open: true, inputValue: "" });
      return search === undefined
        ? opened
        : opened
            .evolve({ unsentQuery: "" })
            .run(
              Ask.make({ query: "", delay: 0, after: search.answer?.id ?? 0 }),
            );
    },
  },
  parts: (p, model) => {
    const {
      items,
      search,
      ungrouped,
      openingQuery: _openingQuery,
      isShown: _isShown,
      tracksPresentation: _tracksPresentation,
      preserveOnEscape,
      ...props
    } = p.props;
    const isInline = props.inline === true;
    const results: SearchResults =
      search === undefined
        ? {
            rows: items,
            isHeldBack: false,
            isBusy: false,
            note: model.inputValue === "" ? "untyped" : "settled",
            error: undefined,
          }
        : resultsOf(model, isInline ? model.inputValue : undefined);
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
                disabled: results.isHeldBack || item.disabled,
              })),
              ...items.filter(({ value }) => !values.has(value)).map(kitItem),
            ],
          };
    const isWaiting = search !== undefined && model.open && isWaitingFor(model);
    return p.child(KitCombobox.Combobox, {
      props: {
        locale: LOCALE,
        ...props,
        ...listed,
        open: model.open && !isInline,
        inputValue: model.inputValue,
      },
      onEmit: {
        RequestedOpen: () => SearchMessage.RequestedOpen(),
        RequestedClose: ({ reason }) =>
          SearchMessage.RequestedClose({ reason }),
        Picked: ({ value, reason }) =>
          preserveOnEscape && reason === "escape-key"
            ? undefined
            : SearchMessage.Picked({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          preserveOnEscape && reason === "escape-key"
            ? undefined
            : SearchMessage.RequestedInputValue({ inputValue, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => ({
        ...combobox,
        input: p.part(combobox.input, (b) =>
          b.on(
            "keydown",
            ({ key, composing }) =>
              isWaiting && key === "Enter" && !composing
                ? SearchMessage.PressedEnterWhileWaiting()
                : undefined,
            { preventDefault: true },
          ),
        ),
        listed: shown,
        query: model.inputValue,
        isBusy: model.open && results.isBusy,
        note: results.note,
        error: results.error,
        isAppSearch: search !== undefined,
      }),
    });
  },
});
