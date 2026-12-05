import type { Showcase } from "#site/showcase.ts";

import { HStackAlignment } from "./examples/HStackAlignment.ts";
import hStackAlignmentCode from "./examples/HStackAlignment.ts?raw";
import { HStackToolbar } from "./examples/HStackToolbar.ts";
import hStackToolbarCode from "./examples/HStackToolbar.ts?raw";
import { HStackWrap } from "./examples/HStackWrap.ts";
import hStackWrapCode from "./examples/HStackWrap.ts?raw";

export const showcase: Showcase = {
  slug: "h-stack",
  name: "HStack",
  description: "A Stack in a row, aligned with hAlign and vAlign.",
  examples: [
    {
      id: "toolbar",
      title: "Toolbar",
      description:
        "A title and actions pushed apart with hAlign between, each group its own HStack.",
      code: hStackToolbarCode,
      render: (h) => HStackToolbar(h, {}),
    },
    {
      id: "alignment",
      title: "Alignment",
      description: "hAlign places items along the row.",
      code: hStackAlignmentCode,
      render: (h) => HStackAlignment(h, {}),
    },
    {
      id: "wrap",
      title: "Wrap",
      description: "With wrap, items that do not fit move to the next line.",
      code: hStackWrapCode,
      render: (h) => HStackWrap(h, {}),
    },
  ],
};
