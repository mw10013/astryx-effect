import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Theme",
  description:
    "Draws a part of a page in its own theme and color mode, whatever the page around it uses.",
  examples: [
    {
      id: "side-by-side",
      title: "Two themes on one page",
      description:
        "The same booking form in two themes. Each brings its colors, corners and type, and follows the page's mode.",
      file: "ThemeSideBySide",
    },
    {
      id: "mode",
      title: "Mode",
      description:
        "One theme held light and held dark, and one that follows the page.",
      file: "ThemeModes",
    },
    {
      id: "glyphs",
      title: "Glyphs and indicators",
      description:
        "A theme can swap the glyph behind a name, answer an icon's variant, and draw its own checkbox and radio marks.",
      file: "ThemeGlyphs",
    },
    {
      id: "values",
      title: "Values",
      description:
        "themeOf reads the nearest theme's tokens as plain values, for a canvas or an email that CSS cannot reach.",
      file: "ThemeTokenValues",
    },
  ],
};
