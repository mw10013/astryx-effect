import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Icon",
  description: "Any icon library's glyph with the theme's size and color.",
  examples: [
    {
      id: "sizes",
      title: "Sizes",
      description:
        "Extra small, small, medium and large: 12, 16, 20 and 24 pixels.",
      file: "IconSizes",
    },
    {
      id: "colors",
      title: "Colors",
      description:
        "Semantic and palette colors; inherit, the default, takes the text color.",
      file: "IconColors",
    },
    {
      id: "label",
      title: "Decorative and named",
      description:
        "Without a label an icon is hidden from assistive tech; with one it is an image with that name.",
      file: "IconLabel",
    },
  ],
};
