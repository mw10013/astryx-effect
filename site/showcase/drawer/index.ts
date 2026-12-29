import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Drawer",
  description:
    "A side panel that slides in over the page for detail views, such as a table row's details, with its open state in the model.",
  examples: [
    {
      id: "row-details",
      title: "Row details",
      description:
        "Each Details button opens the drawer on that member. On a phone the drawer fills the width. Escape, the scrim and the close button ask to close, and focus returns to the button that opened it.",
      file: "DrawerRowDetails",
    },
    {
      id: "outside-press",
      title: "Stays open on an outside press",
      description:
        "With disablePointerDismissal, only Escape, a swipe and the close button ask to close. Help also passes modal: false, so it draws no scrim and the page stays usable.",
      file: "DrawerOutsidePress",
    },
  ],
};
