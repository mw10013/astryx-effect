import type { Showcase } from "#site/showcase.ts";

import { DrawerRowDetails } from "./examples/DrawerRowDetails.ts";
import drawerRowDetailsCode from "./examples/DrawerRowDetails.ts?raw";

export const showcase: Showcase = {
  slug: "drawer",
  name: "Drawer",
  description:
    "A side panel that slides in over the page for detail views, such as a table row's details, with its open state in the model.",
  examples: [
    {
      id: "row-details",
      title: "Row details",
      description:
        "Each row's Details button opens the drawer on that member. Escape, the scrim and the close button ask to close, and focus returns to the button that opened it.",
      code: drawerRowDetailsCode,
      render: (h) => DrawerRowDetails(h, {}),
    },
  ],
};
