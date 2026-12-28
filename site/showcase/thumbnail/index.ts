import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Thumbnail",
  description:
    "A 64-pixel square preview of a picture in an inset border, with optional open and remove buttons, a loading state, and a placeholder without a picture or when it fails to load.",
  examples: [
    {
      id: "states",
      title: "Picture, placeholder, failed and loading",
      description:
        "A named picture, a decorative one hidden from assistive tech, the placeholder without a picture, and the placeholder after a picture fails to load. `isLoading` pulses a skeleton without a picture, and puts a spinner over one.",
      file: "ThumbnailStates",
    },
    {
      id: "actions",
      title: "Open and remove",
      description:
        "`onPress` makes the picture a button named “Open …”, whose tooltip is `label`. Hover a static thumbnail to see its label. `onRemove` draws the remove button with its tooltip, shown on hover and keyboard focus. `isDisabled` dims both and makes them inert.",
      file: "ThumbnailActions",
    },
  ],
};
