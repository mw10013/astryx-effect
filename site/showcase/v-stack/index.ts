import type { Showcase } from "#site/showcase.ts";

import { VStackAlignment } from "./examples/VStackAlignment.ts";
import vStackAlignmentCode from "./examples/VStackAlignment.ts?raw";
import { VStackSection } from "./examples/VStackSection.ts";
import vStackSectionCode from "./examples/VStackSection.ts?raw";

export const showcase: Showcase = {
  slug: "v-stack",
  name: "VStack",
  description: "A Stack in a column, aligned with hAlign and vAlign.",
  examples: [
    {
      id: "section",
      title: "Section",
      description:
        "A heading and its supporting line tight together, then an action further down.",
      code: vStackSectionCode,
      render: (h) => VStackSection(h, {}),
    },
    {
      id: "alignment",
      title: "Alignment",
      description:
        "hAlign places items across the column; stretch fills its width.",
      code: vStackAlignmentCode,
      render: (h) => VStackAlignment(h, {}),
    },
  ],
};
