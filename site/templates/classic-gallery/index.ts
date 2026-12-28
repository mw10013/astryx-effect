import type { Template } from "#site/templates.ts";

import { ClassicGallery } from "./ClassicGallery.ts";
import code from "./ClassicGallery.ts?raw";

export const template: Template = {
  slug: "classic-gallery",
  name: "Gallery - Classic",
  description:
    "A grid of equal picture tiles under a centered intro, with tabs that filter the pictures by category.",
  code,
  render: (h) => ClassicGallery(h, {}),
};
