import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "SyntaxTheme",
  description: "The colors of the code inside it, apart from the page's theme.",
  examples: [
    {
      id: "presets",
      title: "Presets",
      description:
        "Astryx ships twelve presets. One block can take its own with the syntaxTheme prop instead.",
      file: "SyntaxThemePresets",
    },
    {
      id: "own",
      title: "Your own colors",
      description:
        "defineSyntaxTheme takes a color for each token, or a light and a dark one.",
      file: "SyntaxThemeOwn",
    },
  ],
};
