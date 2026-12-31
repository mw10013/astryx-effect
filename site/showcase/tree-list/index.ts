import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TreeList",
  description:
    "Nested rows that expand and collapse, such as a file tree or a settings outline.",
  examples: [
    {
      id: "files",
      title: "File tree",
      description:
        "Items nest in children, and isExpanded opens a folder at first. Press a file to select it, or use the arrow keys, Home, End and Enter. Collapse src to see animatedLayout move the rows and caption together.",
      file: "TreeListFiles",
    },
    {
      id: "links",
      title: "Links, descriptions and badges",
      description:
        "href makes a row a link, description adds a line under the label, and endContent sits at the row's end. header names the tree.",
      file: "TreeListLinks",
    },
    {
      id: "looks",
      title: "Density and guides",
      description:
        "density sets the rows' spacing. The noGuides variant drops the connector lines.",
      file: "TreeListLooks",
    },
  ],
};
