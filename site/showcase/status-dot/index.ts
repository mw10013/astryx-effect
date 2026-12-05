import type { Showcase } from "#site/showcase.ts";

import { StatusDotInList } from "./examples/StatusDotInList.ts";
import statusDotInListCode from "./examples/StatusDotInList.ts?raw";
import { StatusDotService } from "./examples/StatusDotService.ts";
import statusDotServiceCode from "./examples/StatusDotService.ts?raw";
import { StatusDotVariants } from "./examples/StatusDotVariants.ts";
import statusDotVariantsCode from "./examples/StatusDotVariants.ts?raw";

export const showcase: Showcase = {
  slug: "status-dot",
  name: "StatusDot",
  description:
    "A small dot in a status color, named for assistive tech, that can pulse.",
  examples: [
    {
      id: "variants",
      title: "Variants",
      description:
        "Five status colors. label names the dot as an image; the visible text beside it is hidden from assistive tech so the status is read once.",
      code: statusDotVariantsCode,
      render: (h) => StatusDotVariants(h, {}),
    },
    {
      id: "service",
      title: "Pulsing",
      description:
        "isPulsing fades the dot in and out for a status that is still changing, unless the user reduces motion. Pick a state.",
      code: statusDotServiceCode,
      render: (h) => StatusDotService(h, {}),
    },
    {
      id: "in-list",
      title: "In a list",
      description:
        "A StatusDot as a ListItem's endContent, as a chat list draws presence.",
      code: statusDotInListCode,
      render: (h) => StatusDotInList(h, {}),
    },
  ],
};
