/**
 * Finds the word before the caret that opens a composer's suggestions, such as
 * `@an` or `/rep`.
 */

import * as Schema from "effect/Schema";

export const ChatTrigger = Schema.Struct({
  /** What opens the suggestions, such as `@`: at the start or after a space. */
  character: Schema.String,
  /** Whether a query can hold spaces, as a person's full name does. */
  hasMultiWordQuery: Schema.optional(Schema.Boolean),
  /** Names the list; `Suggestions` by default. */
  label: Schema.optional(Schema.String),
  /**
   * Said when nothing fits the query; `No results` by default, or nothing with
   * `hasMultiWordQuery`.
   */
  emptyText: Schema.optional(Schema.String),
  /** Said while the app looks; `Searching…` by default. */
  loadingText: Schema.optional(Schema.String),
});
export type ChatTrigger = typeof ChatTrigger.Type;

/** Past this, a query with spaces is prose, not a name. */
const MAX_MULTI_WORD_QUERY = 64;

export interface TriggerMatch {
  readonly character: string;
  readonly query: string;
  /** How much of the text's end the trigger and its query take. */
  readonly length: number;
}

/** The trigger nearest the end of `text`, which ends at the caret. */
export const matchTrigger = (
  text: string,
  triggers: readonly ChatTrigger[],
): TriggerMatch | undefined =>
  triggers
    .flatMap(({ character, hasMultiWordQuery }): readonly TriggerMatch[] => {
      if (character === "") return [];
      let at = text.lastIndexOf(character);
      while (at > 0 && !/\s/u.test(text.charAt(at - 1)))
        at = text.lastIndexOf(character, at - 1);
      if (at === -1) return [];
      const query = text.slice(at + character.length);
      const isQuery =
        hasMultiWordQuery === true
          ? !/^\s|\n/u.test(query) && query.length <= MAX_MULTI_WORD_QUERY
          : !/\s/u.test(query);
      return isQuery ? [{ character, query, length: text.length - at }] : [];
    })
    .toSorted(
      (a, b) => a.length - b.length || b.character.length - a.character.length,
    )[0];
