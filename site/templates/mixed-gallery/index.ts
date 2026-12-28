import type { Template } from "#site/templates.ts";

import { MixedGallery } from "./MixedGallery.ts";
import code from "./MixedGallery.ts?raw";

export const template: Template = {
  slug: "mixed-gallery",
  name: "Gallery - Mixed",
  description:
    "A wide picture beside a smaller one, over a row of three; on a narrow page the pictures stack in one column.",
  code,
  render: (h) => MixedGallery(h, {}),
};
