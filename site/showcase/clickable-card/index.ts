import type { Showcase } from "#site/showcase.ts";

import { ClickableCardAction } from "./examples/ClickableCardAction.ts";
import clickableCardActionCode from "./examples/ClickableCardAction.ts?raw";
import { ClickableCardLinks } from "./examples/ClickableCardLinks.ts";
import clickableCardLinksCode from "./examples/ClickableCardLinks.ts?raw";

export const showcase: Showcase = {
  slug: "clickable-card",
  name: "ClickableCard",
  description:
    "A card that is one navigation or action target, with nested controls that keep their own clicks.",
  examples: [
    {
      id: "action",
      title: "Action",
      description:
        "A click anywhere on the card presses its button; the Share button inside presses only itself.",
      code: clickableCardActionCode,
      render: (h) => ClickableCardAction(h, {}),
    },
    {
      id: "links",
      title: "Links",
      description:
        "With href the card is a link, so a middle click opens it in a new tab; a disabled card fades and keeps its tab stop.",
      code: clickableCardLinksCode,
      render: (h) => ClickableCardLinks(h, {}),
    },
  ],
};
