import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "MediaTheme",
  description:
    "Text and controls that read on a photo, a video or a colored surface, in either page mode.",
  examples: [
    {
      id: "photo",
      title: "Over a photo",
      description:
        "ImageMode samples the lower half of each photo. MediaTheme draws light text on the dark ridge and dark text on the pale meadow.",
      file: "MediaThemePhoto",
    },
    {
      id: "auto",
      title: "Measured",
      description:
        "auto measures the color under it and changes sides only where the page's text would not read.",
      file: "MediaThemeAuto",
    },
  ],
};
