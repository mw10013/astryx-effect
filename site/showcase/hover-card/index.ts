import type { Showcase } from "#site/showcase.ts";

import { HoverCardBasic } from "./examples/HoverCardBasic.ts";
import hoverCardBasicCode from "./examples/HoverCardBasic.ts?raw";
import { HoverCardContent } from "./examples/HoverCardContent.ts";
import hoverCardContentCode from "./examples/HoverCardContent.ts?raw";
import { HoverCardSides } from "./examples/HoverCardSides.ts";
import hoverCardSidesCode from "./examples/HoverCardSides.ts?raw";

export const showcase: Showcase = {
  slug: "hover-card",
  name: "HoverCard",
  description:
    "A card that previews what a link leads to while the link is hovered or focused with the keyboard.",
  examples: [
    {
      id: "basic",
      title: "Basic",
      description:
        "Resting the pointer on the link, or focusing it with Tab, opens the card above it after the kit's delay; leaving both, or Escape, closes it.",
      code: hoverCardBasicCode,
      render: (h) => HoverCardBasic(h, {}),
    },
    {
      id: "content",
      title: "Rich content",
      description:
        "Below the link at the start, with shorter delays and no dashed underline. The pointer can cross to the card without closing it.",
      code: hoverCardContentCode,
      render: (h) => HoverCardContent(h, {}),
    },
    {
      id: "sides",
      title: "Sides",
      description:
        "The kit's side places each card; the model holds which one is open.",
      code: hoverCardSidesCode,
      render: (h) => HoverCardSides(h, {}),
    },
  ],
};
