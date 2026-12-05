import type { Showcase } from "#site/showcase.ts";

import { ListLinks } from "./examples/ListLinks.ts";
import listLinksCode from "./examples/ListLinks.ts?raw";
import { ListMarkers } from "./examples/ListMarkers.ts";
import listMarkersCode from "./examples/ListMarkers.ts?raw";
import { ListNav } from "./examples/ListNav.ts";
import listNavCode from "./examples/ListNav.ts?raw";

export const showcase: Showcase = {
  slug: "list",
  name: "List",
  description:
    "Rows of a label, a description and start and end content, static, pressable or linked.",
  examples: [
    {
      id: "nav",
      title: "Pressable rows",
      description:
        "onPress makes a row a button; isSelected fills it and marks it current. Press a row to select it.",
      code: listNavCode,
      render: (h) => ListNav(h, {}),
    },
    {
      id: "links",
      title: "Links and dividers",
      description:
        "href makes a row a link. hasDividers draws a line between rows; edge bleed reaches the card's edges.",
      code: listLinksCode,
      render: (h) => ListLinks(h, {}),
    },
    {
      id: "markers",
      title: "Markers and headers",
      description:
        "listStyle draws bullets or numbers, start sets the first number, and header names the list.",
      code: listMarkersCode,
      render: (h) => ListMarkers(h, {}),
    },
  ],
};
