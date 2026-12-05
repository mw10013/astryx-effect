import type { Showcase } from "#site/showcase.ts";

import { ThumbnailAttachments } from "./examples/ThumbnailAttachments.ts";
import thumbnailAttachmentsCode from "./examples/ThumbnailAttachments.ts?raw";
import { ThumbnailStates } from "./examples/ThumbnailStates.ts";
import thumbnailStatesCode from "./examples/ThumbnailStates.ts?raw";

export const showcase: Showcase = {
  slug: "thumbnail",
  name: "Thumbnail",
  description:
    "A 64-pixel square preview of a picture in an inset border, or a placeholder without one.",
  examples: [
    {
      id: "states",
      title: "Picture, decorative and placeholder",
      description:
        "A named picture, a decorative one hidden from assistive tech, and the placeholder without a picture.",
      code: thumbnailStatesCode,
      render: (h) => ThumbnailStates(h, {}),
    },
    {
      id: "attachments",
      title: "Attachments",
      description:
        "A file list with a thumbnail per file. The button swaps each preview for the placeholder and back.",
      code: thumbnailAttachmentsCode,
      render: (h) => ThumbnailAttachments(h, {}),
    },
  ],
};
