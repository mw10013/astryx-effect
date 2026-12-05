import type { Showcase } from "#site/showcase.ts";

import { TextEmphasis } from "./examples/TextEmphasis.ts";
import textEmphasisCode from "./examples/TextEmphasis.ts?raw";
import { TextTruncation } from "./examples/TextTruncation.ts";
import textTruncationCode from "./examples/TextTruncation.ts?raw";
import { TextTypes } from "./examples/TextTypes.ts";
import textTypesCode from "./examples/TextTypes.ts?raw";

export const showcase: Showcase = {
  slug: "text",
  name: "Text",
  description:
    "Text in one of the theme's types, which set its size, weight and line height.",
  examples: [
    {
      id: "types",
      title: "Types",
      description:
        "Every built-in type; a display type renders as a heading through as.",
      code: textTypesCode,
      render: (h) => TextTypes(h, {}),
    },
    {
      id: "emphasis",
      title: "Weight, color and decoration",
      description:
        "weight and color override the type's own; strikethrough and tabular numbers are flags.",
      code: textEmphasisCode,
      render: (h) => TextEmphasis(h, {}),
    },
    {
      id: "truncation",
      title: "Truncation and alignment",
      description:
        "maxLines cuts the text with an ellipsis after one or more lines; justify aligns it.",
      code: textTruncationCode,
      render: (h) => TextTruncation(h, {}),
    },
  ],
};
