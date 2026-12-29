import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Tokenizer",
  description:
    "A searchable multi-select whose picks show as removable tokens inside the field, for tags, people and filters.",
  examples: [
    {
      id: "tags",
      title: "Tag picker",
      description:
        "Enter picks the highlighted tag, and Backspace in the empty field removes the last one. The app keeps the text and offers to create a tag that no other matches. It refuses a sixth tag in its `update` and says why with `props.invalid` and `error`.",
      file: "TokenizerTags",
    },
    {
      id: "server-search",
      title: "Search on a server",
      description:
        "The app answers each `Queried` in `props.search`, and keeps the picked people in `props.items` for their tokens.",
      file: "TokenizerServerSearch",
    },
    {
      id: "overflow",
      title: "One row until focus",
      description:
        "`tokenOverflowBehavior` folds the tokens past one row behind a count. Focus unfolds them in place, or over what is below.",
      file: "TokenizerOverflow",
    },
    {
      id: "end-content",
      title: "End content",
      description:
        "Buttons at the field's end, which the tokens keep clear of.",
      file: "TokenizerEndContent",
    },
    {
      id: "states",
      title: "Read-only and disabled",
      description:
        "A read-only list opens and can be browsed. Neither field draws a button that removes a token.",
      file: "TokenizerStates",
    },
  ],
};
