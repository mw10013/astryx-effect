import type { Showcase } from "#site/showcase.ts";

import { StackAlignment } from "./examples/StackAlignment.ts";
import stackAlignmentCode from "./examples/StackAlignment.ts?raw";
import { StackDirection } from "./examples/StackDirection.ts";
import stackDirectionCode from "./examples/StackDirection.ts?raw";
import { StackScrollable } from "./examples/StackScrollable.ts";
import stackScrollableCode from "./examples/StackScrollable.ts?raw";

export const showcase: Showcase = {
  slug: "stack",
  name: "Stack",
  description:
    "Arranges items in a row or a column with a gap from the spacing scale.",
  examples: [
    {
      id: "direction",
      title: "Direction",
      description:
        "The same three items, stacked in the direction the model holds.",
      code: stackDirectionCode,
      render: (h) => StackDirection(h, {}),
    },
    {
      id: "alignment",
      title: "Alignment",
      description:
        "justify spreads items along the main axis and align centers them on the cross axis.",
      code: stackAlignmentCode,
      render: (h) => StackAlignment(h, {}),
    },
    {
      id: "scrollable",
      title: "Scrollable",
      description: "A fixed height with isScrollable scrolls the overflow.",
      code: stackScrollableCode,
      render: (h) => StackScrollable(h, {}),
    },
  ],
};
