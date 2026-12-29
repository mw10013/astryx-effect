/** What dictation tells a composer. */

import * as Schema from "effect/Schema";
import * as UiSchema from "effect/ui/UiSchema";

export const ChatWords = UiSchema.TaggedEnum({
  /**
   * `text` replaces the last one of the same `utterance`, until `isFinal`. No
   * two dictations share an `utterance`.
   */
  Heard: {
    utterance: Schema.String,
    text: Schema.String,
    isFinal: Schema.Boolean,
  },
  /** Keeps the words of the last utterance. */
  Finished: {},
  /** Takes the words of an utterance that is not final back out. */
  Cancelled: {},
});
export type ChatWords = typeof ChatWords.Type;
