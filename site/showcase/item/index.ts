import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Item",
  description:
    "One row of a label and description between a start and an end slot. List draws its rows with it.",
  examples: [
    {
      id: "people",
      title: "Pressable, with a button",
      description:
        "onPress makes the whole row a button, and a Button in the end slot keeps its own press.",
      file: "ItemPeople",
    },
    {
      id: "status",
      title: "Static rows",
      description:
        "Without onPress or href, a row only shows. isHighlighted fills it as a hovered one, isSelected as the current one.",
      file: "ItemStatus",
    },
    {
      id: "text",
      title: "Long text",
      description:
        "Text stays on one line until labelLines or descriptionLines allow more. layout inline puts both on one line.",
      file: "ItemText",
    },
    {
      id: "swipe",
      title: "Swipe to act",
      description:
        "With behavior commit a swipe never leaves the row open: it goes all the way, or springs back. A row outside a List needs a box that clips it.",
      file: "ItemSwipe",
    },
  ],
};
