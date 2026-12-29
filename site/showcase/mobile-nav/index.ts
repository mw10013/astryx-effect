import type { ShowcasePage } from "#site/showcase.ts";
export const showcase: ShowcasePage = {
  name: "MobileNav",
  description: "A controlled navigation drawer with a heading and links.",
  examples: [
    {
      id: "standalone",
      title: "Choose a workspace",
      description:
        "The trigger and drawer share the kit's focus and dismiss behavior.",
      file: "MobileNavWorkspace",
    },
  ],
};
