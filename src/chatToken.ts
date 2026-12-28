/**
 * An inline token of a chat message, such as a mention or an attached file, as
 * data: the message that shows it, the composer that edits it and the app's
 * own storage share it.
 */

import * as Schema from "effect/Schema";

/**
 * - `id` names what it stands for, such as a person's id.
 * - `value` is its text in the message, such as `@ana`.
 * - `label` is what a reader sees.
 * - `variant` and `icon` are its `Badge`'s: a color, and an icon's name.
 */
export const ChatToken = Schema.Struct({
  id: Schema.String,
  value: Schema.String,
  label: Schema.String,
  variant: Schema.optional(
    Schema.Literals([
      "neutral",
      "info",
      "success",
      "warning",
      "error",
      "blue",
      "cyan",
      "green",
      "orange",
      "pink",
      "purple",
      "red",
      "teal",
      "yellow",
    ]),
  ),
  icon: Schema.optional(Schema.String),
});

export type ChatToken = typeof ChatToken.Type;

const escaped = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

/**
 * Splits `text` at each token's `value`. Where two values start alike, the
 * longer wins, so `@ana` never takes the start of `@anabel`. A token with an
 * empty value matches nothing.
 */
export const splitTokens = (
  text: string,
  tokens: readonly ChatToken[],
): readonly (string | ChatToken)[] => {
  const byValue = new Map(
    tokens
      .filter(({ value }) => value !== "")
      .map((token) => [token.value, token]),
  );
  if (byValue.size === 0) return text === "" ? [] : [text];
  const values = [...byValue.keys()]
    .toSorted((a, b) => b.length - a.length)
    .map(escaped);
  return text
    .split(new RegExp(`(${values.join("|")})`, "u"))
    .filter((part) => part !== "")
    .map((part) => byValue.get(part) ?? part);
};
