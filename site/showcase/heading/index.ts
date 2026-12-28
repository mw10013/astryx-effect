import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Heading",
  description:
    "A heading from h1 to h6, sized by its level or by a display type.",
  examples: [
    {
      id: "levels",
      title: "Levels",
      description: "level sets the element and the size.",
      file: "HeadingLevels",
    },
    {
      id: "display",
      title: "Display types",
      description:
        "A display type gives a heading a larger size and keeps its element.",
      file: "HeadingDisplay",
    },
    {
      id: "outline",
      title: "Outline, truncation and color",
      description:
        "accessibilityLevel announces another level than the one drawn; maxLines cuts a long heading, and hasTruncateTooltip shows its whole text on hover or tap.",
      file: "HeadingOutline",
    },
  ],
};
