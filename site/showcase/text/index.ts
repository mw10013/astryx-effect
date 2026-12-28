import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Text",
  description:
    "Text in one of the theme's types, which set its size, weight and line height.",
  examples: [
    {
      id: "types",
      title: "Types",
      description:
        "Every built-in type; a display type renders as a heading through as.",
      file: "TextTypes",
    },
    {
      id: "emphasis",
      title: "Weight, color and decoration",
      description:
        "weight and color override the type's own; strikethrough and tabular numbers are flags.",
      file: "TextEmphasis",
    },
    {
      id: "truncation",
      title: "Truncation and alignment",
      description:
        "Hover over clipped text to read it in a tooltip with hasTruncateTooltip. The centered example uses hasCapsize to trim space above and below the letters.",
      file: "TextTruncation",
    },
    {
      id: "measure",
      title: "Detect clipped text",
      description:
        "TrackTruncation reports when text stops fitting, so a control can offer the full note.",
      file: "TextMeasure",
    },
  ],
};
