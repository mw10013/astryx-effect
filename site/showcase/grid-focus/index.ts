import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "GridFocus",
  description:
    "Arrow keys over a grid you draw, such as a palette or a planner. The grid is one tab stop, and Home, End, Ctrl+Home and Ctrl+End reach its ends.",
  examples: [
    {
      id: "palette",
      title: "A color palette",
      description:
        "Each swatch is a button you draw. The arrow keys move between them, and Enter or Space picks one.",
      file: "GridFocusPalette",
    },
    {
      id: "planner",
      title: "Weeks that turn",
      description:
        "Moving past the first or last shift turns the week, as Page Up and Page Down do. The keys skip a shift that is closed.",
      file: "GridFocusPlanner",
    },
  ],
};
