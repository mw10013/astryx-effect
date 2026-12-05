import type { Showcase } from "#site/showcase.ts";

import { LinkActions } from "./examples/LinkActions.ts";
import linkActionsCode from "./examples/LinkActions.ts?raw";
import { LinkInText } from "./examples/LinkInText.ts";
import linkInTextCode from "./examples/LinkInText.ts?raw";
import { LinkStyles } from "./examples/LinkStyles.ts";
import linkStylesCode from "./examples/LinkStyles.ts?raw";

export const showcase: Showcase = {
  slug: "link",
  name: "Link",
  description:
    "A link in the theme's link color, underlined on hover, inline in text or on its own.",
  examples: [
    {
      id: "in-text",
      title: "In running text",
      description:
        "An external link opens in a new tab with a glyph; a disabled one keeps its tab stop and drops its href.",
      code: linkInTextCode,
      render: (h) => LinkInText(h, {}),
    },
    {
      id: "styles",
      title: "Color, underline and type",
      description:
        "color, hasUnderline and the label's type, size and weight set the look.",
      code: linkStylesCode,
      render: (h) => LinkStyles(h, {}),
    },
    {
      id: "actions",
      title: "Click handlers",
      description: "A handler goes on the returned builder.",
      code: linkActionsCode,
      render: (h) => LinkActions(h, {}),
    },
  ],
};
