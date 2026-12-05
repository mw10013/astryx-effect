import type { Showcase } from "#site/showcase.ts";

import { IconColors } from "./examples/IconColors.ts";
import iconColorsCode from "./examples/IconColors.ts?raw";
import { IconLabel } from "./examples/IconLabel.ts";
import iconLabelCode from "./examples/IconLabel.ts?raw";
import { IconSizes } from "./examples/IconSizes.ts";
import iconSizesCode from "./examples/IconSizes.ts?raw";

export const showcase: Showcase = {
  slug: "icon",
  name: "Icon",
  description: "Any icon library's glyph with the theme's size and color.",
  examples: [
    {
      id: "sizes",
      title: "Sizes",
      description:
        "Extra small, small, medium and large: 12, 16, 20 and 24 pixels.",
      code: iconSizesCode,
      render: (h) => IconSizes(h, {}),
    },
    {
      id: "colors",
      title: "Colors",
      description:
        "Semantic and palette colors; inherit, the default, takes the text color.",
      code: iconColorsCode,
      render: (h) => IconColors(h, {}),
    },
    {
      id: "label",
      title: "Decorative and named",
      description:
        "Without a label an icon is hidden from assistive tech; with one it is an image with that name.",
      code: iconLabelCode,
      render: (h) => IconLabel(h, {}),
    },
  ],
};
