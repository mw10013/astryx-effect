import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "BottomSheet",
  description:
    "A panel that rises from the bottom edge for filters, short forms and details on a phone, dragged closed by its grab bar, with its open state in the model.",
  examples: [
    {
      id: "filters",
      title: "Filters",
      description:
        "A hug sheet is as tall as its content. Escape, the scrim, a drag down and the button ask to close.",
      file: "BottomSheetFilters",
    },
    {
      id: "form",
      title: "Keeps a form open",
      description:
        "With disablePointerDismissal a press on the scrim does nothing, and the update refuses a swipe, so the sheet slides back and the draft stays. Escape and the buttons close it.",
      file: "BottomSheetForm",
    },
    {
      id: "snap-points",
      title: "Snap points",
      description:
        "The sheet rests at half the screen or at its own height, 1. Drag the grab bar, or press the button, the kit's snapTrigger, which works from the keyboard.",
      file: "BottomSheetSnapPoints",
    },
  ],
};
