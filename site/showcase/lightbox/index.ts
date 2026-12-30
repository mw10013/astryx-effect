import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Lightbox",
  description:
    "A fullscreen viewer for photos and videos over the kit's Dialog, one item or a gallery whose index lives in the model.",
  examples: [
    {
      id: "single",
      title: "Single photo",
      description:
        "One photo with its caption; Close, Escape and a press beside the photo all ask to close, and focus returns to the button.",
      file: "LightboxSingle",
    },
    {
      id: "gallery",
      title: "Gallery with zoom",
      description:
        "Choose A red dune to expand its caption with more and collapse it with less. Previous and Next, the arrow keys and a swipe move the index, and the counter and live region follow it. A double-click, a pinch, + or the Zoom button zooms the photo, and a drag or the arrow keys pan it.",
      file: "LightboxGallery",
    },
  ],
};
