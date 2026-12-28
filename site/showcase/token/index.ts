import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Token",
  description:
    "A compact label for a tag or a choice, that can be pressed or removed.",
  examples: [
    {
      id: "links",
      title: "Link",
      description: "A linked token takes the reader to the sprint board.",
      file: "TokenLinks",
    },
    {
      id: "colors",
      title: "Colors and sizes",
      description:
        "Eleven colors, three sizes, and an icon or end content beside the label.",
      file: "TokenColors",
    },
    {
      id: "select",
      title: "Pressable",
      description:
        "Each token is a button; pressing one chooses it and colors it blue, pressing it again clears the choice.",
      file: "TokenSelect",
    },
    {
      id: "remove",
      title: "Removable",
      description: "A remove button on each token takes it out of the list.",
      file: "TokenRemove",
    },
  ],
};
