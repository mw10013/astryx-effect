import type { Showcase } from "#site/showcase.ts";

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
        "Matches open on focus and leave out the picked tags; Enter adds the highlighted one, Backspace in the empty field removes the last, and a query no tag matches offers to create it. Five tags at most, and a clear button.",
      code: tokenizerTagsCode,
      render: (h) => TokenizerTags(h, {}),
    },
  ],
};
