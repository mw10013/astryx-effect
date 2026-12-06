import type { Showcase } from "#site/showcase.ts";

import { ScrollableAreaLog } from "./examples/ScrollableAreaLog.ts";
import scrollableAreaLogCode from "./examples/ScrollableAreaLog.ts?raw";
import { ScrollableAreaWide } from "./examples/ScrollableAreaWide.ts";
import scrollableAreaWideCode from "./examples/ScrollableAreaWide.ts?raw";

export const showcase: Showcase = {
  slug: "scrollable-area",
  name: "ScrollableArea",
  description:
    "A scroll viewport that joins the tab order while its content overflows.",
  examples: [
    {
      id: "log",
      title: "Vertical",
      description:
        "A fixed height over a long list, with the kit's scrollbar in Astryx's neutral color.",
      code: scrollableAreaLogCode,
      render: (h) => ScrollableAreaLog(h, {}),
    },
    {
      id: "wide",
      title: "Horizontal",
      description: "A single long line that scrolls on the inline axis.",
      code: scrollableAreaWideCode,
      render: (h) => ScrollableAreaWide(h, {}),
    },
  ],
};
