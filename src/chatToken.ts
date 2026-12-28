import * as Schema from "effect/Schema";

/**
 * An inline token of a chat message, such as a mention or an attached file.
 *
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

/** Splits `text` at each token's `value`; the longer of two that start alike wins. */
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
