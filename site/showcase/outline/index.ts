import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Outline",
  description:
    "A page's table of contents, which marks the section being read.",
  examples: [
    {
      id: "markdown",
      title: "From Markdown",
      description:
        "The outline and the article use the same heading IDs, including repeated headings.",
      file: "OutlineMarkdown",
    },
    {
      id: "scroll-spy",
      title: "Beside a scrolling article",
      description:
        "The outline finds its headings by id and follows whatever scrolls them, here the article. Scroll it, or press a link.",
      file: "OutlineScrollSpy",
    },
    {
      id: "density",
      title: "Compact, with nested levels",
      description:
        "A heading's level indents its link. activeId marks an item without the scroll spy.",
      file: "OutlineCompact",
    },
  ],
};
