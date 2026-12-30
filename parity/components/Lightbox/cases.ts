import type { LightboxMedia } from "#astryx-effect/Lightbox.ts";
import type { Case, ExpectedDiff } from "#parity/cases.ts";

/**
 * A lightbox opened from its "Open lightbox" button. Parity's modal cases are
 * `Dialog`'s alone, so the box stands in for the viewport: the button sits in
 * a box nearly the viewport's size, and the case's state presses Enter on it,
 * as a keyboard user opens the viewer, then focuses one of its controls.
 * The box's screenshot is the open viewer over that area.
 */
export interface LightboxProps {
  readonly media: LightboxMedia | readonly LightboxMedia[];
  readonly index?: number | undefined;
  readonly hasZoom?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Lightbox: {
      readonly props: LightboxProps;
      readonly children: readonly [];
    };
  }
}

export const OPEN_LABEL = "Open lightbox";

/** The box's height: the 800px viewport less the page's 16px padding. */
export const BOX_HEIGHT = 768;
const BOX_WIDTH = 1248;

/** A flat photo, drawn the same on both pages, `width` by `height`. */
const photo = (fill: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><rect width="100%" height="100%" fill="${fill}"/><circle cx="${String(width / 2)}" cy="${String(height / 2)}" r="${String(height / 4)}" fill="#fff"/></svg>`,
  )}`;

const LANDSCAPE = { src: photo("#3b6e8f", 1600, 1000), alt: "A lake" };
const PORTRAIT = { src: photo("#8f5a3b", 800, 1200), alt: "A canyon" };
const SQUARE = { src: photo("#4f8f3b", 900, 900), alt: "A field" };

const CAPTION = "Lake Tahoe at dawn, from the north shore";
const LONG_CAPTION = Array.from(
  { length: 12 },
  () => "A caption long enough to pass the band's two lines.",
).join(" ");

const GALLERY = [
  { ...LANDSCAPE, caption: CAPTION },
  PORTRAIT,
  { ...SQUARE, caption: "A field in June" },
] as const;

const open = (focus: string) =>
  ({
    pseudo: "focus-visible",
    target: OPEN_LABEL,
    key: "Enter",
    opensPopover: true,
    focusInside: focus,
  }) as const;

const NO_MORE_LINK = {
  reason:
    'The port leaves out the caption\'s "more" link, so a caption past two lines ends in an ellipsis alone',
  differences: {
    darwin: [
      'text "band\'s two lines. A caption long enough ": words, "band\'s two lines. A caption long enough to pass the band\'s two lines. A caption long" in the port',
      'text "more": only Astryx draws it',
    ],
    linux: [
      'text "band\'s two lines. A caption long enough ": words, "band\'s two lines. A caption long enough to pass the band\'s two lines. A caption long enough" in the port',
      'text "more": only Astryx draws it',
    ],
  },
} as const satisfies ExpectedDiff;

const lightbox = (id: string, props: LightboxProps, focus: string): Case => ({
  id,
  width: BOX_WIDTH,
  node: { component: "Lightbox", props, children: [] },
  state: open(focus),
});

export const cases: readonly Case[] = [
  lightbox("lightbox-single", { media: LANDSCAPE }, "Close"),
  lightbox("lightbox-single-portrait", { media: PORTRAIT }, "Close"),
  lightbox(
    "lightbox-single-caption",
    { media: { ...LANDSCAPE, caption: CAPTION } },
    "Close",
  ),
  {
    ...lightbox(
      "lightbox-caption-long",
      { media: { ...LANDSCAPE, caption: LONG_CAPTION } },
      "Close",
    ),
    expectedDiff: NO_MORE_LINK,
  },
  // The first item: Previous is disabled, so Next takes the focus.
  lightbox("lightbox-gallery-first", { media: GALLERY, index: 0 }, "Next"),
  lightbox(
    "lightbox-zoom",
    { media: GALLERY, index: 0, hasZoom: true },
    "Zoom",
  ),
  // An item with no caption keeps the band's space, with no backing.
  lightbox("lightbox-gallery-middle", { media: GALLERY, index: 1 }, "Previous"),
  lightbox("lightbox-gallery-last", { media: GALLERY, index: 2 }, "Close"),
  // No alt: the region reads "Image 2 of 3".
  lightbox(
    "lightbox-gallery-no-alt",
    {
      media: GALLERY.map((item) => ({ ...item, alt: "" })),
      index: 1,
    },
    "Previous",
  ),
];
