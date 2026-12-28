import type { Template } from "#site/templates.ts";

import { LibraryPage } from "./LibraryPage.ts";
import code from "./LibraryPage.ts?raw";

export const template: Template = {
  slug: "library",
  name: "Card Grid",
  description:
    "A card grid grouped by topic, narrowed by a search and by category toggles that fold into a menu, with a way back when nothing matches.",
  code,
  render: (h) => LibraryPage(h, {}),
};
