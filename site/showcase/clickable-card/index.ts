import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ClickableCard",
  description:
    "A card that is one navigation or action target, with nested controls that keep their own clicks.",
  examples: [
    {
      id: "action",
      title: "Action",
      description:
        "A click anywhere on the card presses its button; the Share button inside presses only itself.",
      file: "ClickableCardAction",
    },
    {
      id: "links",
      title: "Links",
      description:
        "With href the card is a link, so a middle click opens it in a new tab; a disabled card fades and keeps its tab stop.",
      file: "ClickableCardLinks",
    },
  ],
};
