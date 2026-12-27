import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Section",
  description:
    "A band of content with its own background, padding and dividers, reaching its container's edges.",
  examples: [
    {
      id: "variants",
      title: "Variants and dividers",
      description:
        "variant sets the background; dividers draws borders on the sides it names.",
      file: "SectionVariants",
    },
    {
      id: "padding",
      title: "Padding",
      description: "padding takes a step of the spacing scale; 4 by default.",
      file: "SectionPadding",
    },
    {
      id: "form",
      title: "A page section",
      description: "width, maxWidth and paddingBlock shape a form's section.",
      file: "SectionForm",
    },
  ],
};
