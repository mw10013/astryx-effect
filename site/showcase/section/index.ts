import type { Showcase } from "#site/showcase.ts";

import { SectionForm } from "./examples/SectionForm.ts";
import sectionFormCode from "./examples/SectionForm.ts?raw";
import { SectionPadding } from "./examples/SectionPadding.ts";
import sectionPaddingCode from "./examples/SectionPadding.ts?raw";
import { SectionVariants } from "./examples/SectionVariants.ts";
import sectionVariantsCode from "./examples/SectionVariants.ts?raw";

export const showcase: Showcase = {
  slug: "section",
  name: "Section",
  description:
    "A band of content with its own background, padding and dividers, reaching its container's edges.",
  examples: [
    {
      id: "variants",
      title: "Variants and dividers",
      description:
        "variant sets the background; dividers draws borders on the sides it names.",
      code: sectionVariantsCode,
      render: (h) => SectionVariants(h, {}),
    },
    {
      id: "padding",
      title: "Padding",
      description: "padding takes a step of the spacing scale; 4 by default.",
      code: sectionPaddingCode,
      render: (h) => SectionPadding(h, {}),
    },
    {
      id: "form",
      title: "A page section",
      description: "width, maxWidth and paddingBlock shape a form's section.",
      code: sectionFormCode,
      render: (h) => SectionForm(h, {}),
    },
  ],
};
