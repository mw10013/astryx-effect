import { Button } from "#astryx-effect/Button.ts";
import { InputGroup, InputGroupText } from "#astryx-effect/InputGroup.ts";
import { Token } from "#astryx-effect/Token.ts";
import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Tokenizer: (h, { props: { hasBlueTokens, endButtons, ...props } }) =>
    Tokenizer(h, {
      ...props,
      endContent: endButtons?.map((label) =>
        Button(h, { label, variant: "ghost", size: "sm" }),
      ),
      renderToken:
        hasBlueTokens === true
          ? (_, token) => Token(h, { ...token, color: "blue" })
          : undefined,
    }),
  TokenizerInGroup: (h, { props: { tokenizer, addon, ...group } }) =>
    InputGroup(h, { ...group, props: {} }, (inputGroup) => [
      InputGroupText(h, { children: addon }),
      Tokenizer(h, { ...tokenizer, inputGroup }),
    ]),
};
