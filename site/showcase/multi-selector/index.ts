import type { Showcase } from "#site/showcase.ts";

import { MultiSelectorDisplays } from "./examples/MultiSelectorDisplays.ts";
import multiSelectorDisplaysCode from "./examples/MultiSelectorDisplays.ts?raw";
import { MultiSelectorSections } from "./examples/MultiSelectorSections.ts";
import multiSelectorSectionsCode from "./examples/MultiSelectorSections.ts?raw";
import { MultiSelectorSelectAll } from "./examples/MultiSelectorSelectAll.ts";
import multiSelectorSelectAllCode from "./examples/MultiSelectorSelectAll.ts?raw";
import { MultiSelectorTags } from "./examples/MultiSelectorTags.ts";
import multiSelectorTagsCode from "./examples/MultiSelectorTags.ts?raw";
import { MultiSelectorVariants } from "./examples/MultiSelectorVariants.ts";
import multiSelectorVariantsCode from "./examples/MultiSelectorVariants.ts?raw";

export const showcase: Showcase = {
  slug: "multi-selector",
  name: "MultiSelector",
  description:
    "A checkbox dropdown that picks several values and shows them as a count, labels or badges.",
  examples: [
    {
      id: "tags",
      title: "Categories",
      description:
        "Badges in the box, a search that filters the list, a clear button, and an app that offers to create a category the search doesn't find.",
      code: multiSelectorTagsCode,
      render: (h) => MultiSelectorTags(h, {}),
    },
    {
      id: "select-all",
      title: "Select all",
      description: "The app's own button selects every option in its update.",
      code: multiSelectorSelectAllCode,
      render: (h) => MultiSelectorSelectAll(h, {}),
    },
    {
      id: "displays",
      title: "Count, labels and badges",
      description:
        "Past three labels or badges, the rest of the selection is a count.",
      code: multiSelectorDisplaysCode,
      render: (h) => MultiSelectorDisplays(h, {}),
    },
    {
      id: "sections",
      title: "Sections",
      description:
        "Options grouped under headings, a divider between groups, a disabled option, and the checkbox at the row's end.",
      code: multiSelectorSectionsCode,
      render: (h) => MultiSelectorSections(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "The bordered input, the secondary and ghost boxes for toolbars, a read-only selector, which opens but can't be changed, and a disabled one.",
      code: multiSelectorVariantsCode,
      render: (h) => MultiSelectorVariants(h, {}),
    },
  ],
};
