import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { SideGallery } from "./SideGallery.ts";
import code from "./SideGallery.ts?raw";

export const template: Template = {
  slug: "side-gallery",
  name: "Gallery - Side",
  description:
    "A headline, call to action and three figures beside a three-by-three grid of square pictures.",
  code,
  render: (h) => ToastViewport(h, { view: () => SideGallery(h, {}) }),
};
