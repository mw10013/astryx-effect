import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

import { ChatToken } from "./chatToken.ts";

/**
 * What goes in a composer's draft at one place: text, or a token, which the
 * editor gives its `id`.
 */
export const ChatInsertion = Schema.Union([
  Schema.String,
  Schema.Struct(Struct.omit(ChatToken.fields, ["id"])),
]);
export type ChatInsertion = typeof ChatInsertion.Type;

export const isPlainText = (insertion: ChatInsertion): insertion is string =>
  Predicate.isString(insertion);
