import type { Showcase } from "#site/showcase.ts";

import { TopNavMenuProducts } from "./examples/TopNavMenuProducts.ts";
import topNavMenuProductsCode from "./examples/TopNavMenuProducts.ts?raw";

export const showcase: Showcase = {
  slug: "top-nav-menu",
  name: "TopNavMenu",
  description:
    "A top nav item that opens a menu of rich rows on hover or a press.",
  examples: [
    {
      id: "products",
      title: "Products menu",
      description:
        "Two link rows and an action row, which reports the pick to the model.",
      code: topNavMenuProductsCode,
      render: (h) => TopNavMenuProducts(h, {}),
    },
  ],
};
