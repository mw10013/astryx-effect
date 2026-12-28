import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { ProductDetail } from "./ProductDetail.ts";
import code from "./ProductDetail.ts?raw";

export const template: Template = {
  slug: "product-detail",
  name: "Product Detail",
  description:
    "One product: an image gallery beside its price, options, quantity and purchase buttons, with collapsible details below.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => ProductDetail(h, {}) }),
};
