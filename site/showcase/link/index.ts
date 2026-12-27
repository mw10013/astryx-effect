import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Link",
  description:
    "A link in the theme's link color, underlined on hover, inline in text or on its own.",
  examples: [
    {
      id: "in-text",
      title: "In running text",
      description:
        "An external link opens in a new tab with a glyph; a disabled one keeps its tab stop and drops its href.",
      file: "LinkInText",
    },
    {
      id: "styles",
      title: "Color, underline and type",
      description:
        "color, hasUnderline and the label's type, size and weight set the look.",
      file: "LinkStyles",
    },
    {
      id: "actions",
      title: "Click handlers",
      description: "A handler goes on the returned builder.",
      file: "LinkActions",
    },
  ],
};
