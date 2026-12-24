import type { ThumbnailLookProps } from "#astryx-effect/Thumbnail.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, STATES, text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own, and with flags for
// the two actions in place of their handlers.
type ThumbnailProps = Omit<ThumbnailLookProps, "xstyle"> & {
  readonly isOpenable?: boolean | undefined;
  readonly isRemovable?: boolean | undefined;
};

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

/** A picture that fails to decode, so both hosts draw the placeholder. */
const BROKEN = "data:image/png;base64,AAAA";

const NAMED = { src: PICTURE, alt: "A circle on a band", label: "band.svg" };
const NAME = "band.svg — A circle on a band";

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
  { id: "thumbnail-image-label", width: W, node: thumbnail(NAMED) },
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
      thumbnail(NAMED),
      text("band.svg"),
    ),
  },
  {
    id: "thumbnail-failed",
    width: W,
    node: thumbnail({ src: BROKEN, alt: "A broken picture" }),
  },
  {
    id: "thumbnail-skeleton",
    width: W,
    node: thumbnail({ isLoading: true }),
  },
  {
    id: "thumbnail-uploading",
    width: W,
    node: thumbnail({ ...NAMED, isLoading: true }),
  },
  {
    id: "thumbnail-open",
    width: W,
    node: thumbnail({ ...NAMED, isOpenable: true }),
  },
  ...STATES.map((pseudo) => ({
    id: `thumbnail-open-${pseudo}`,
    width: W,
    node: thumbnail({ ...NAMED, isOpenable: true }),
    state: { pseudo, target: `Open ${NAME}` },
    expectedDiff:
      pseudo === "focus-visible"
        ? {
            reason:
              "The kit's tooltip opens on keyboard-visible focus, and its top edge shows below the thumbnail; Astryx's opens only for focus the user moved",
          }
        : undefined,
  })),
  {
    id: "thumbnail-remove-always",
    width: W,
    node: thumbnail({ ...NAMED, isRemovable: true, showRemoveOn: "always" }),
  },
  {
    id: "thumbnail-remove-hover-rest",
    width: W,
    node: thumbnail({ ...NAMED, isRemovable: true }),
  },
  ...STATES.map((pseudo) => ({
    id: `thumbnail-remove-${pseudo}`,
    width: W,
    node: thumbnail({ ...NAMED, isRemovable: true }),
    state: { pseudo, target: `Remove ${NAME}` },
    expectedDiff:
      pseudo === "focus-visible"
        ? {
            reason:
              "The port draws the label's tooltip on the open button alone. Astryx's also opens on the remove button's focus, and its top edge shows",
          }
        : undefined,
  })),
  {
    id: "thumbnail-open-remove",
    width: W,
    node: thumbnail({
      ...NAMED,
      isOpenable: true,
      isRemovable: true,
      showRemoveOn: "always",
    }),
  },
  {
    id: "thumbnail-disabled",
    width: W,
    node: thumbnail({
      ...NAMED,
      isOpenable: true,
      isRemovable: true,
      showRemoveOn: "always",
      isDisabled: true,
    }),
  },
  {
    id: "thumbnail-disabled-placeholder",
    width: W,
    node: thumbnail({ label: "untitled.png", isDisabled: true }),
  },
];
