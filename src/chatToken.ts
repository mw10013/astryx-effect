import * as Schema from "effect/Schema";

/**
 * An inline token of a chat message, such as a mention or an attached file.
 *
 * - `id` tells it from the message's other tokens, so a person mentioned twice
 *   has two.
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

/**
 * Splits `text` at each token's `value`; the longer of two that start alike
 * wins. Tokens that share a value take its places in order, and the last of
 * them any that are left.
 */
export const splitTokens = (
  text: string,
  tokens: readonly ChatToken[],
): readonly (string | ChatToken)[] => {
  const sought = [...Map.groupBy(tokens, ({ value }) => value)]
    .filter(([value]) => value !== "")
    .map(([value, sharing]) => ({
      value,
      tokens: sharing.values(),
      token: sharing[0],
      at: text.indexOf(value),
    }));
  const parts: (string | ChatToken)[] = [];
  let end = 0;
  for (;;) {
    for (const each of sought)
      if (each.at !== -1 && each.at < end)
        each.at = text.indexOf(each.value, end);
    const [next] = sought
      .filter(({ at }) => at !== -1)
      .toSorted((a, b) => a.at - b.at || b.value.length - a.value.length);
    if (next === undefined) break;
    next.token = next.tokens.next().value ?? next.token;
    if (next.token === undefined) break;
    parts.push(text.slice(end, next.at), next.token);
    end = next.at + next.value.length;
  }
  parts.push(text.slice(end));
  return parts.filter((part) => part !== "");
};
