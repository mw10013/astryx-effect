import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { GalleryHero } from "./GalleryHero.ts";
import code from "./GalleryHero.ts?raw";

export const template: Template = {
  slug: "gallery-hero",
  name: "Gallery - Hero",
  description:
    "A centered headline, short blurb and paired call-to-action buttons over a row of three portrait pictures.",
  code,
  render: (h) => ToastViewport(h, { view: () => GalleryHero(h, {}) }),
};
