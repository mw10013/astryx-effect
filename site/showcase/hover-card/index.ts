import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "HoverCard",
  description:
    "A card that previews what a link leads to while the link is hovered or focused with the keyboard.",
  examples: [
    {
      id: "basic",
      title: "Basic",
      description:
        "Resting the pointer on the link, or focusing it with Tab, opens the card above it after the kit's delay; leaving both, or Escape, closes it.",
      file: "HoverCardBasic",
    },
    {
      id: "content",
      title: "Rich content",
      description:
        "Below the link at the start, with shorter delays and no dashed underline. The pointer can cross to the card without closing it.",
      file: "HoverCardContent",
    },
    {
      id: "sides",
      title: "Sides",
      description:
        "The kit's side places each card; the model holds which one is open.",
      file: "HoverCardSides",
    },
  ],
};
