import type { Showcase } from "#site/showcase.ts";

import { ThumbnailActions } from "./examples/ThumbnailActions.ts";
import thumbnailActionsCode from "./examples/ThumbnailActions.ts?raw";
import { ThumbnailAttachments } from "./examples/ThumbnailAttachments.ts";
import thumbnailAttachmentsCode from "./examples/ThumbnailAttachments.ts?raw";
import { ThumbnailLoading } from "./examples/ThumbnailLoading.ts";
import thumbnailLoadingCode from "./examples/ThumbnailLoading.ts?raw";
import { ThumbnailStates } from "./examples/ThumbnailStates.ts";
import thumbnailStatesCode from "./examples/ThumbnailStates.ts?raw";

export const showcase: Showcase = {
  slug: "thumbnail",
  name: "Thumbnail",
  description:
    "A 64-pixel square preview of a picture in an inset border, with optional open and remove buttons, a loading state, and a placeholder without a picture or when it fails to load.",
  examples: [
    {
      id: "states",
      title: "Picture, decorative, placeholder and failed",
      description:
        "A named picture, a decorative one hidden from assistive tech, the placeholder without a picture, and the placeholder after a picture fails to load.",
      code: thumbnailStatesCode,
      render: (h) => ThumbnailStates(h, {}),
    },
    {
      id: "actions",
      title: "Open and remove",
      description:
        "`onPress` makes the picture a button named “Open …”, whose tooltip is `label`. `onRemove` draws the remove button, shown on hover and keyboard focus. `isDisabled` dims both and makes them inert.",
      code: thumbnailActionsCode,
      render: (h) => ThumbnailActions(h, {}),
    },
    {
      id: "loading",
      title: "Loading",
      description:
        "`isLoading` pulses a skeleton without a picture, and puts a spinner over the picture while it uploads.",
      code: thumbnailLoadingCode,
      render: (h) => ThumbnailLoading(h, {}),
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
