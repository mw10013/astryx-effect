import { InputGroup, InputGroupText } from "#astryx-effect/InputGroup.ts";
import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Tokenizer: (h, node) => Tokenizer(h, node.props),
  TokenizerInGroup: (h, { props: { tokenizer, addon, ...group } }) =>
    InputGroup(h, { ...group, props: {} }, (inputGroup) => [
      InputGroupText(h, { children: addon }),
      Tokenizer(h, { ...tokenizer, inputGroup }),
    ]),
};
