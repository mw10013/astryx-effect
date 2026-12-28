import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { ProductGallery } from "./ProductGallery.ts";
import code from "./ProductGallery.ts?raw";

export const template: Template = {
  slug: "product-gallery",
  name: "Gallery - Product",
  description:
    "A grid of product cards, each with a picture, name, description and price, under a headline with a call to action.",
  code,
  render: (h) => ToastViewport(h, { view: () => ProductGallery(h, {}) }),
};
