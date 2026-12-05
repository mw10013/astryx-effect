import type { ThumbnailProps as PortThumbnailProps } from "#astryx-effect/Thumbnail.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type ThumbnailProps = Omit<PortThumbnailProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Thumbnail: {
      readonly props: ThumbnailProps;
      readonly children: readonly [];
    };
  }
}

/**
 * A picture that loads at once, wider than tall, so `object-fit: cover`
 * crops its sides: a blue band with an amber circle and a green edge.
 */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#3b82f6"/><circle cx="100" cy="50" r="40" fill="#f59e0b"/><rect width="60" height="100" fill="#10b981"/></svg>',
)}`;

const thumbnail = (props: ThumbnailProps): Node => ({
  component: "Thumbnail",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "thumbnail-image",
    width: W,
    node: thumbnail({ src: PICTURE, alt: "A circle on a band" }),
  },
  {
    id: "thumbnail-image-label",
    width: W,
    node: thumbnail({
      src: PICTURE,
      alt: "A circle on a band",
      label: "band.svg",
    }),
  },
  {
    id: "thumbnail-decorative",
    width: W,
    node: thumbnail({ src: PICTURE }),
  },
  { id: "thumbnail-placeholder", width: W, node: thumbnail({}) },
  {
    id: "thumbnail-in-row",
    width: W,
    node: hstack(
      { gap: 3, vAlign: "center" },
      thumbnail({ src: PICTURE, alt: "A circle on a band", label: "band.svg" }),
      text("band.svg"),
    ),
  },
];
