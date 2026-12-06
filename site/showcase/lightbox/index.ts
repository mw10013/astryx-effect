import type { Showcase } from "#site/showcase.ts";

import { LightboxGallery } from "./examples/LightboxGallery.ts";
import lightboxGalleryCode from "./examples/LightboxGallery.ts?raw";
import { LightboxSingle } from "./examples/LightboxSingle.ts";
import lightboxSingleCode from "./examples/LightboxSingle.ts?raw";

export const showcase: Showcase = {
  slug: "lightbox",
  name: "Lightbox",
  description:
    "A fullscreen viewer for photos and videos over the kit's Dialog, one item or a gallery whose index lives in the model.",
  examples: [
    {
      id: "single",
      title: "Single photo",
      description:
        "One photo with its caption; Close, Escape and a press beside the photo all ask to close, and focus returns to the button.",
      code: lightboxSingleCode,
      render: (h) => LightboxSingle(h, {}),
    },
    {
      id: "gallery",
      title: "Gallery",
      description:
        "Opens at the photo pressed; Previous and Next, the arrow keys and a swipe move the index, and the counter and live region follow it.",
      code: lightboxGalleryCode,
      render: (h) => LightboxGallery(h, {}),
    },
  ],
};
