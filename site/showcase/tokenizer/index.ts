import type { Showcase } from "#site/showcase.ts";

import { TokenizerStates } from "./examples/TokenizerStates.ts";
import tokenizerStatesCode from "./examples/TokenizerStates.ts?raw";
import { TokenizerTags } from "./examples/TokenizerTags.ts";
import tokenizerTagsCode from "./examples/TokenizerTags.ts?raw";

export const showcase: Showcase = {
  slug: "tokenizer",
  name: "Tokenizer",
  description:
    "A searchable multi-select whose picks show as removable tokens inside the field, for tags, people and filters.",
  examples: [
    {
      id: "tags",
      title: "Tag picker",
      description:
        "Enter picks the highlighted tag, and Backspace in the empty field removes the last one. The app keeps the text and offers to create a tag that no other matches. It refuses a sixth tag in its `update` and says why with `props.invalid` and `error`.",
      code: tokenizerTagsCode,
      render: (h) => TokenizerTags(h, {}),
    },
    {
      id: "states",
      title: "Read-only and disabled",
      description:
        "A read-only list opens and can be browsed. Neither field draws a button that removes a token.",
      code: tokenizerStatesCode,
      render: (h) => TokenizerStates(h, {}),
    },
  ],
};
