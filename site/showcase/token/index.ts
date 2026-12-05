import type { Showcase } from "#site/showcase.ts";

import { TokenColors } from "./examples/TokenColors.ts";
import tokenColorsCode from "./examples/TokenColors.ts?raw";
import { TokenRemove } from "./examples/TokenRemove.ts";
import tokenRemoveCode from "./examples/TokenRemove.ts?raw";
import { TokenSelect } from "./examples/TokenSelect.ts";
import tokenSelectCode from "./examples/TokenSelect.ts?raw";

export const showcase: Showcase = {
  slug: "token",
  name: "Token",
  description:
    "A compact label for a tag or a choice, that can be pressed or removed.",
  examples: [
    {
      id: "colors",
      title: "Colors and sizes",
      description:
        "Eleven colors, three sizes, and an icon or end content beside the label.",
      code: tokenColorsCode,
      render: (h) => TokenColors(h, {}),
    },
    {
      id: "select",
      title: "Pressable",
      description:
        "Each token is a button; pressing one chooses it and colors it blue, pressing it again clears the choice.",
      code: tokenSelectCode,
      render: (h) => TokenSelect(h, {}),
    },
    {
      id: "remove",
      title: "Removable",
      description: "A remove button on each token takes it out of the list.",
      code: tokenRemoveCode,
      render: (h) => TokenRemove(h, {}),
    },
  ],
};
