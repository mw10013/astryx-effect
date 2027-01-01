// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Lightbox`: the kit's `Dialog` with the look of Astryx 0.7.35
 * `Lightbox/Lightbox.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Dialog` documents it, and the
 * swipe between photos is the kit's `trackSwipe`. The caller holds `index`,
 * and the port sends the next one from the buttons, the arrow keys and the
 * swipe. `hasZoom`'s zoom is `lightboxZoom.ts`'s.
 *
 * Left out: a zoomed photo's coast and its give past an edge, and paging from
 * that edge; the spring on release of a touch drag.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as Swipe from "effect/ui/kit/Swipe";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import type { ButtonBehaviorProps } from "./Button.ts";
import { layerStructureReset } from "./Dialog.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LightboxZoom, type ZoomTransform } from "./lightboxZoom.ts";
import { linkButton } from "./Link.ts";
import { mediaSurface } from "./mediaSurface.ts";
import { Text, TrackTruncation } from "./Text.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type LightboxMediaType = "image" | "video";

/** One photo or video. */
export interface LightboxMedia {
  readonly src: string;
  /** The image's alt text, or the video's `aria-label`. */
  readonly alt: string;
  /** Drawn in a band under the media, two lines at most. */
  readonly caption?: string | undefined;
  /** `image` by default. */
  readonly type?: LightboxMediaType | undefined;
}

// Copied from Astryx 0.7.35 `Lightbox/Lightbox.tsx`.
const CAPTION_BACKING = `color-mix(in srgb, ${colorVars["--color-on-light"]} 90%, transparent)`;

// Copied from Astryx 0.7.35 `Lightbox/Lightbox.tsx`, with `pointerEvents:
// none` on the dialog and its stage, and `auto` on the media and the caption,
// so a press beside the media reaches the kit's backdrop. `backdrop` is
// Astryx's `::backdrop`.
const styles = stylex.create({
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: colorVars["--color-overlay"],
    opacity: "var(--lightbox-backdrop, 1)",
    backdropFilter: "blur(2px)",
  },
  dialog: {
    position: "fixed",
    inset: 0,
    width: "100vw",
    height: stylex.firstThatWorks("100dvh", "100vh"),
    maxWidth: "none",
    maxHeight: "none",
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    overflow: "hidden",
    outline: "none",
    pointerEvents: "none",
  },
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    position: "relative",
  },
  mediaGroup: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    alignSelf: "stretch",
    flexGrow: 1,
    minHeight: 0,
    maxWidth: "100%",
    maxHeight: "100%",
    overflow: "var(--lightbox-overflow, hidden)",
  },
  imageWrapper: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    position: "relative",
    overflow: "var(--lightbox-overflow, hidden)",
    cursor: "default",
    userSelect: "none",
    minHeight: 0,
  },
  track: {
    position: "absolute",
    inset: 0,
    display: "grid",
    gridTemplateColumns: "100%",
    gridTemplateRows: "minmax(0, 1fr) auto",
  },
  slide: {
    transitionProperty: "translate",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  drag: {
    translate: "var(--swipe-movement-x, 0px) 0",
  },
  neighbour: {
    opacity: "var(--lightbox-chrome, 1)",
  },
  page: {
    position: "relative",
    gridColumn: "1",
    gridRow: "1 / span 2",
    display: "grid",
    gridTemplateColumns: "100%",
    gridTemplateRows: "subgrid",
    minHeight: 0,
    willChange: "translate",
  },
  pageMedia: {
    gridRow: "1",
    minHeight: 0,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "var(--lightbox-overflow, hidden)",
  },
  captionBand: {
    gridRow: "2",
    position: "relative",
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    minWidth: 0,
    boxSizing: "content-box",
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    blockSize: `calc(${spacingVars["--spacing-2"]} + 2lh)`,
    paddingBlockEnd: `calc(${spacingVars["--spacing-3"]} + env(safe-area-inset-bottom, 0px))`,
    backgroundColor: CAPTION_BACKING,
    pointerEvents: "auto",
  },
  captionBandBare: {
    backgroundColor: "transparent",
  },
  captionInBand: {
    display: "flex",
    minWidth: 0,
    maxWidth: "100%",
  },
  captionOpen: {
    position: "absolute",
    insetInline: 0,
    insetBlockEnd: 0,
    justifyContent: "center",
    maxWidth: "none",
    paddingBlockEnd: `calc(${spacingVars["--spacing-3"]} + env(safe-area-inset-bottom, 0px))`,
    backgroundColor: CAPTION_BACKING,
  },
  captionTextOpen: {
    maxBlockSize: `calc(60dvh - ${spacingVars["--spacing-3"]} - env(safe-area-inset-bottom, 0px))`,
    overflowY: "auto",
    touchAction: "pan-y pinch-zoom",
  },
  captionLessPlace: {
    display: "inline-block",
    visibility: "hidden",
    marginInlineStart: spacingVars["--spacing-1"],
    "::before": { content: '"less"' },
  },
  captionScrolling: {
    paddingInlineEnd: `calc(${spacingVars["--spacing-3"]} + 4ch + ${spacingVars["--spacing-1"]})`,
  },
  captionTogglePlace: {
    float: { default: "right", ':is([dir="rtl"] *)': "left" },
    marginInlineStart: spacingVars["--spacing-1"],
    visibility: "hidden",
    blockSize: "2lh",
    shapeOutside: "inset(calc(100% - 1lh + 0.5px) 0 0 0)",
    "::before": { content: '"more"' },
  },
  captionToggle: {
    position: "absolute",
    insetInlineEnd: spacingVars["--spacing-3"],
    insetBlockEnd: 0,
  },
  captionBody: {
    position: "relative",
    display: "flex",
    alignItems: "flex-start",
    minWidth: 0,
    maxWidth: "100%",
  },
  captionClamped: {
    flexShrink: 1,
    minWidth: 0,
  },
  image: {
    touchAction: "pinch-zoom",
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
    pointerEvents: "auto",
    transformOrigin: "0 0",
  },
  zoomStage: {
    position: "relative",
  },
  imageZoomable: {
    cursor: "zoom-in",
    touchAction: "none",
  },
  imageZoomed: {
    cursor: { default: "grab", ":active": "grabbing" },
  },
  imageEased: {
    transitionProperty: "transform",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  // Astryx's photo box is the zoom button. This one lies over the box, since
  // the kit's swipe ignores a press on a button.
  zoomButton: {
    gridColumn: "1",
    gridRow: "1",
    position: "relative",
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    pointerEvents: "none",
  },
  zoomButtonFocusInset: {
    outlineOffset: {
      default: "0",
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  video: {
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
    outline: "none",
    pointerEvents: "auto",
  },
  caption: {
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: 0,
    paddingInline: spacingVars["--spacing-3"],
    maxWidth: "600px",
    flexShrink: 0,
  },
  closeButton: {
    position: "absolute",
    top: spacingVars["--spacing-3"],
    insetInlineEnd: spacingVars["--spacing-3"],
    zIndex: 1,
  },
  navButton: {
    position: "absolute",
    top: "50%",
    translate: "0 -50%",
    zIndex: 1,
  },
  navPrev: {
    insetInlineStart: spacingVars["--spacing-3"],
  },
  navNext: {
    insetInlineEnd: spacingVars["--spacing-3"],
  },
  counter: {
    position: "absolute",
    top: spacingVars["--spacing-3"],
    insetInlineStart: spacingVars["--spacing-3"],
    zIndex: 1,
    pointerEvents: "auto",
  },
  controlButton: {
    pointerEvents: "auto",
  },
  chromeLayer: {
    opacity: "var(--lightbox-chrome, 1)",
    position: "absolute",
    inset: 0,
    zIndex: 2,
    pointerEvents: "none",
  },
  controlBacking: {
    display: "inline-flex",
    backgroundColor: `color-mix(in srgb, ${colorVars["--color-on-light"]} 75%, transparent)`,
    borderRadius: radiusVars["--radius-full"],
  },
  counterBacking: {
    backgroundColor: `color-mix(in srgb, ${colorVars["--color-on-light"]} 75%, transparent)`,
    borderRadius: radiusVars["--radius-full"],
    paddingInline: spacingVars["--spacing-2"],
  },
  onDark: {
    color: colorVars["--color-on-dark"],
  },
});

// Copied from Astryx 0.7.35 `utils/rtlStyles.ts`.
const rtlStyles = stylex.create({
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

// Astryx's English strings, from `@astryx.lightbox.*`.
const CLOSE_LABEL = "Close";
const PREVIOUS_LABEL = "Previous";
const NEXT_LABEL = "Next";
const VIEWER_LABEL = "Media viewer";
const ZOOM_LABEL = "Zoom";
const ZOOMED_IN = "Zoomed in, use arrow keys to pan";
const ZOOMED_OUT = "Zoomed out";

const PagingMessage = UiSchema.TaggedEnum({
  LeftPage: { index: Schema.Number },
  Offscreen: { index: Schema.Number },
  Closed: {},
});

const Paging = Html.component({
  name: "AstryxLightboxPaging",
  props: Schema.Struct({ index: Schema.Number, open: Schema.Boolean }),
  model: Schema.Array(Schema.Number),
  message: PagingMessage,
  restore: false,
}).make({
  init: () => [],
  onPropsChange: (props, previous) =>
    props.open && previous.open
      ? PagingMessage.LeftPage({ index: previous.index })
      : PagingMessage.Closed(),
  update: {
    Closed: () => [],
    LeftPage: ($, { index }) => [
      ...$.model.filter((i) => i !== $.props.index && i !== index),
      index,
    ],
    Offscreen: ($, { index }) => $.model.filter((i) => i !== index),
  },
  parts: (p, outgoing) => ({
    outgoing,
    page: p.part("div", (b, index: number) =>
      Math.abs(index - p.props.index) <= 1
        ? b
        : b.onMount(
            HtmlMount.OnScreen({}).pipe(
              Mount.map((visible) =>
                visible ? Component.noop : PagingMessage.Offscreen({ index }),
              ),
            ),
          ),
    ),
  }),
});

export const GalleryKeys = Mount.makeStream(
  "Lightbox.GalleryKeys",
  {},
  (popup: HTMLElement) =>
    Stream.fromEventListener<KeyboardEvent>(popup, "keydown").pipe(
      Stream.filter(({ key }) => key === "ArrowLeft" || key === "ArrowRight"),
      Stream.map((event) => {
        event.preventDefault();
        const rtl = getComputedStyle(popup).direction === "rtl";
        return (event.key === "ArrowRight") === rtl ? -1 : 1;
      }),
    ),
);

export const TrackPaging = Mount.makeStream(
  "Lightbox.TrackPaging",
  { args: Swipe.TrackSwipeArgs },
  (track: HTMLElement, args, changes) =>
    Swipe.trackSwipe(track, args, changes).pipe(
      Stream.tap((event) =>
        Effect.sync(() => {
          // The kit leaves a dismissed surface offset. This track stays mounted.
          if (event._tag === "Dismissed")
            track.style.removeProperty("--swipe-movement-x");
        }),
      ),
    ),
);

export const TrackDismiss = Mount.makeStream(
  "Lightbox.TrackDismiss",
  { args: { enabled: Schema.Boolean } },
  (photo: HTMLElement, _, changes) =>
    Stream.switchMap(changes, ({ enabled }) =>
      enabled ? trackDismiss(photo) : Stream.empty,
    ),
);

const trackDismiss = (photo: HTMLElement) =>
  Stream.callback<ReturnType<typeof KitDialog.DialogEvents.RequestedClose>>(
    (queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          const { signal } = controller;
          const layer = photo.closest<HTMLElement>("[data-lightbox-layer]");
          if (!layer) return controller;
          let start: PointerEvent | undefined;
          let dragging = false;
          const reset = () => {
            start = undefined;
            if (!dragging) return;
            dragging = false;
            layer.style.removeProperty("--lightbox-overflow");
            photo.style.removeProperty("translate");
            photo.style.removeProperty("scale");
            layer.style.removeProperty("--lightbox-backdrop");
            layer.style.removeProperty("--lightbox-chrome");
          };
          window.addEventListener(
            "pointerdown",
            (event) => {
              reset();
              if (
                event.target === photo &&
                event.pointerType === "touch" &&
                event.isPrimary
              )
                start = event;
            },
            { signal, capture: true },
          );
          window.addEventListener(
            "pointermove",
            (event) => {
              if (event.pointerId !== start?.pointerId) return;
              const x = event.clientX - start.clientX;
              const y = event.clientY - start.clientY;
              if (!dragging) {
                if (Math.max(Math.abs(x), Math.abs(y)) < 6) return;
                if (y <= Math.abs(x)) {
                  reset();
                  return;
                }
                dragging = true;
                layer.style.setProperty("--lightbox-overflow", "visible");
              }
              // Astryx Lightbox/zoomStage.ts and motion/uikit/zoomMedia.ts.
              const travel = Math.max(0, y);
              const shrink = Math.min(1, 4.91e-6 * travel * travel);
              photo.style.scale = String(1 - shrink);
              photo.style.translate = `${String(x + (shrink * photo.offsetWidth) / 2)}px ${String(travel + (shrink * photo.offsetHeight) / 2)}px`;
              layer.style.setProperty(
                "--lightbox-backdrop",
                String(Math.max(0, 1 - 1.35e-5 * travel * travel)),
              );
              layer.style.setProperty(
                "--lightbox-chrome",
                String(Math.max(0, Math.min(1, 1 - 0.00533 * (travel - 17.8)))),
              );
            },
            { signal },
          );
          window.addEventListener(
            "pointerup",
            (event) => {
              if (event.pointerId !== start?.pointerId) return;
              const dismiss = dragging && event.clientY - start.clientY >= 40;
              reset();
              if (dismiss)
                Queue.offerUnsafe(
                  queue,
                  KitDialog.DialogEvents.RequestedClose({
                    reason: "close-press",
                  }),
                );
            },
            { signal },
          );
          window.addEventListener("pointercancel", reset, { signal });
          window.addEventListener("blur", reset, { signal });
          signal.addEventListener("abort", reset);
          return controller;
        }),
        (controller) =>
          Effect.sync(() => {
            controller.abort();
          }),
      ),
  );

const TrackCaptionScroll = Mount.makeStream(
  "Lightbox.TrackCaptionScroll",
  {},
  (text: HTMLElement) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const resize = new ResizeObserver(() => {
            Queue.offerUnsafe(queue, text.scrollHeight > text.clientHeight + 1);
          });
          resize.observe(text);
          return resize;
        }),
        (resize) =>
          Effect.sync(() => {
            resize.disconnect();
          }),
      ),
    ).pipe(Stream.changes),
);

const CaptionMessage = UiSchema.TaggedEnum({
  ScrollChanged: { scrolling: Schema.Boolean },
  Measured: { cut: Schema.Boolean },
  Toggled: {},
  Reset: {},
});

const Caption = Html.component({
  name: "AstryxLightboxCaption",
  props: Schema.Struct({
    text: Schema.String,
    id: Schema.String,
    open: Schema.Boolean,
  }),
  model: Schema.Struct({
    cut: Schema.Boolean,
    expanded: Schema.Boolean,
    scrolling: Schema.Boolean,
  }),
  message: CaptionMessage,
  restore: false,
}).make({
  init: () => ({ cut: false, expanded: false, scrolling: false }),
  onPropsChange: () => CaptionMessage.Reset(),
  update: {
    Reset: ($) => $.evolve({ expanded: false, scrolling: false }),
    Measured: ($, { cut }) => $.evolve({ cut }),
    ScrollChanged: ($, { scrolling }) => $.evolve({ scrolling }),
    Toggled: ($) => $.evolve({ expanded: !$.model.expanded, scrolling: false }),
  },
  view: (h, { cut, expanded, scrolling }) => {
    const id = h.id("full-caption");
    return withStyleX(elementOf(h, "div"), [
      styles.captionBand,
      expanded && styles.captionBandBare,
    ]).children(
      withStyleX(elementOf(h, "div"), [
        styles.captionInBand,
        expanded && styles.captionOpen,
      ])
        .attr("id", id)
        .attr("data-lightbox-caption", "")
        .children(
          withStyleX(elementOf(h, "div"), styles.captionBody).children(
            Text(h, {
              as: "div",
              type: "body",
              maxLines: expanded ? 0 : 2,
              hasTruncateTooltip: false,
              xstyle: [
                styles.caption,
                styles.captionClamped,
                expanded && styles.captionTextOpen,
                scrolling && styles.captionScrolling,
              ],
            })
              .attr("id", h.props.id)
              .onMount(
                expanded
                  ? TrackCaptionScroll().pipe(
                      Mount.map((scrolling) =>
                        CaptionMessage.ScrollChanged({ scrolling }),
                      ),
                    )
                  : TrackTruncation().pipe(
                      Mount.map((value) =>
                        CaptionMessage.Measured({ cut: value }),
                      ),
                    ),
              )
              .children(
                h.div(
                  cut &&
                    !expanded &&
                    withStyleX(
                      elementOf(h, "span"),
                      styles.captionTogglePlace,
                    ).attr("aria-hidden", "true"),
                  h.props.text,
                  expanded &&
                    !scrolling &&
                    withStyleX(
                      elementOf(h, "span"),
                      styles.captionLessPlace,
                    ).attr("aria-hidden", "true"),
                ),
              ),
            cut &&
              linkButton(
                h,
                elementOf(h, "button")
                  .attr("type", "button")
                  .attr("aria-expanded", expanded ? "true" : "false")
                  .attr("aria-controls", id)
                  .on("click", () => CaptionMessage.Toggled()),
                {
                  color: "inherit",
                  type: "inherit",
                  hasUnderline: true,
                  xstyle: styles.captionToggle,
                },
                expanded ? "less" : "more",
              ),
          ),
        ),
    );
  },
});

type ZoomParts<M> = Parameters<
  NonNullable<Parameters<typeof LightboxZoom<M>>[1]["view"]>
>[0];

/** The props that draw the lightbox, with Astryx's names and values. */
export interface LightboxLookProps<M> {
  /** One item, or an array for a gallery with Previous and Next. */
  readonly media: LightboxMedia | readonly LightboxMedia[];
  /** The gallery item shown, 0 by default. */
  readonly index?: number | undefined;
  /**
   * The message for the item Previous, Next, the arrow keys or a swipe moves
   * to. Without it, a gallery stays where it is.
   */
  readonly onIndexChange?: ((index: number) => M) | undefined;
  /**
   * Zooms an image: by a pinch, a ctrl-wheel, a double-click or a double tap
   * at that point, or by the Zoom button, `+`, `-` and `0`. A drag, a scroll
   * or the arrow keys then pan it. False by default.
   */
  readonly hasZoom?: boolean | undefined;
  /** Plays a video as it shows. */
  readonly hasAutoPlay?: boolean | undefined;
  /** StyleX styles merged after the dialog's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Dialog`'s `key`, `props` and `onEmit`. */
export type LightboxProps<M> = LightboxLookProps<M> &
  Pick<
    View.Child.Options<KitDialog.DialogProps, KitDialog.DialogEvents, M>,
    "key" | "props" | "onEmit"
  >;

export const LightboxOmittedProps = {
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  defaultIndex: {
    rule: "react-runtime",
    reason:
      "A view function keeps no state: the caller holds `index` and moves it on `onIndexChange`.",
  },
} satisfies OmittedProps;

const transformOf = ({ x, y, scale }: ZoomTransform) =>
  `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;

const position = (item: LightboxMedia, index: number, total: number) =>
  item.alt === ""
    ? `Image ${String(index + 1)} of ${String(total)}`
    : `${item.alt}, ${String(index + 1)} of ${String(total)}`;

/**
 * The kit's `Dialog` with Astryx's `Lightbox` look: the media shown over the
 * whole viewport, with Close, and in a gallery Previous, Next and a counter.
 */
export const Lightbox = <M>(h: Html.H<M>, props: LightboxProps<M>) => {
  const items: readonly LightboxMedia[] = Array.isArray(props.media)
    ? props.media
    : [props.media as LightboxMedia];
  const requested = props.index ?? 0;
  const index = Math.max(
    0,
    Math.min(
      Number.isNaN(requested) ? 0 : Math.round(requested),
      items.length - 1,
    ),
  );
  const item = items[index];
  const isGallery = items.length > 1;
  const canPrev = isGallery && index > 0;
  const canNext = isGallery && index < items.length - 1;
  const { onIndexChange } = props;
  const step = (delta: -1 | 1) =>
    onIndexChange === undefined ? undefined : onIndexChange(index + delta);
  const hasCaptionBand = items.some(
    (one) => one.caption !== undefined && one.caption !== "",
  );

  const control = (
    place: stylex.StyleXStyles,
    label: string,
    icon: "close" | "chevronLeft" | "chevronRight",
    behavior: ButtonBehaviorProps<M>,
  ) =>
    withStyleX(elementOf(h, "span"), [place, styles.controlBacking]).children(
      IconButton(h, {
        ...behavior,
        label,
        variant: "ghost",
        icon: Icon(h, {
          icon,
          size: "sm",
          color: "inherit",
          xstyle: [icon !== "close" && rtlStyles.mirror, styles.onDark],
        }),
        xstyle: styles.controlButton,
      }),
    );

  const isZoomable = props.hasZoom === true && item?.type !== "video";

  const media = (
    one: LightboxMedia,
    zoom: ZoomParts<M> | undefined,
    current: boolean,
  ) =>
    one.type === "video"
      ? withStyleX(elementOf(h, "video"), styles.video)
          .attr("src", one.src)
          .attr("aria-label", one.alt)
          .key(current ? "playing" : "preview")
          .attr("controls", "")
          .attr(
            "autoplay",
            current && props.hasAutoPlay === true ? "" : undefined,
          )
          .attr("preload", current ? "auto" : "metadata")
      : withStyleX(
          h.img,
          [
            styles.image,
            zoom !== undefined && styles.imageZoomable,
            zoom?.isZoomed === true && styles.imageZoomed,
            zoom?.isEased === true && styles.imageEased,
          ],
          zoom === undefined ? {} : { transform: transformOf(zoom.transform) },
        )
          .attr("src", one.src)
          .attr("alt", current ? one.alt : "")
          .attr("draggable", "false")
          .onMount(
            TrackDismiss({
              enabled: current && props.props.open && !zoom?.isZoomed,
            }).pipe(
              Mount.map((event) => {
                const { onEmit } = props;
                return (
                  (typeof onEmit === "function"
                    ? onEmit(event)
                    : onEmit?.RequestedClose(event)) ?? Component.noop
                );
              }),
            ),
          );

  const swipe = (isZoomed: boolean) =>
    TrackPaging({
      directions: [
        ...(canNext && !isZoomed ? (["left"] as const) : []),
        ...(canPrev && !isZoomed ? (["right"] as const) : []),
      ],
    }).pipe(
      Mount.map((event) =>
        event._tag === "Dismissed"
          ? (step(event.direction === "left" ? 1 : -1) ?? Component.noop)
          : Component.noop,
      ),
    );

  const dialogView = (
    zoom: ZoomParts<M> | undefined,
    paging: Parameters<NonNullable<Parameters<typeof Paging<M>>[1]["view"]>>[0],
  ) =>
    KitDialog.Dialog(h, {
      key: props.key,
      props: props.props,
      onEmit: props.onEmit,
      view: (dialog) => {
        if (item === undefined) return h.div();
        const captionId = h.id("lightbox-caption", props.key);
        const isZoomed = zoom?.isZoomed === true;
        const indices = new Set([
          ...paging.outgoing,
          index - 1,
          index,
          index + 1,
        ]);
        const pages = [...indices]
          .filter((i) => i >= 0 && i < items.length)
          .toSorted((a, b) => a - b)
          .map((i) => {
            const one = items[i];
            const current = i === index;
            const photoZoom = current && isZoomable ? zoom : undefined;
            const box = withStyleX(elementOf(h, "div"), [
              styles.pageMedia,
              photoZoom !== undefined && styles.zoomStage,
            ]).attr("data-lightbox-page-media", "");
            return withStyleX(
              paging.page(elementOf(h, "div"), i),
              [styles.page, styles.slide, !current && styles.neighbour],
              {
                translate: `calc(${String(i - index)} * (100% + 40px)) 0`,
              },
            )
              .key(`${String(i)}:${one.src}`)
              .attr("data-lightbox-page", String(i))
              .attr("data-current", current ? "" : undefined)
              .attr("inert", current ? undefined : "")
              .attr("aria-hidden", current ? undefined : "true")
              .children(
                (photoZoom?.stage(box) ?? box).children(
                  media(one, photoZoom, current),
                ),
                hasCaptionBand &&
                  (one.caption
                    ? Caption(h, {
                        key: String(i),
                        props: {
                          text: one.caption,
                          id: current ? captionId : h.id("preview", String(i)),
                          open: current && props.props.open,
                        },
                      })
                    : withStyleX(elementOf(h, "div"), [
                        styles.captionBand,
                        styles.captionBandBare,
                      ])),
              );
          });
        const panel = dialog
          .popup(
            withStyleX(
              withThemeProps(
                zoom?.keys(elementOf(h, "div")) ?? elementOf(h, "div"),
                "lightbox",
                {},
              ),
              [
                layerTextReset.reset,
                layerStructureReset.reset,
                styles.dialog,
                overlayPaddingReset.reset,
                props.xstyle,
              ],
            ),
          )
          .attr("aria-describedby", item.caption ? captionId : undefined)
          .attr("aria-label", item.alt === "" ? VIEWER_LABEL : item.alt);
        const popup =
          !isGallery || isZoomed
            ? panel
            : panel.onMount(
                GalleryKeys().pipe(
                  Mount.map((delta) =>
                    (delta === 1 ? canNext : canPrev)
                      ? (step(delta) ?? Component.noop)
                      : Component.noop,
                  ),
                ),
              );
        return h.div(
          dialog.portal(h.div.attr("data-lightbox-layer", ""))?.children(
            dialog.backdrop(withStyleX(elementOf(h, "div"), styles.backdrop)),
            popup.children(
              mediaSurface(elementOf(h, "div"), "dark").children(
                withStyleX(elementOf(h, "div"), styles.container).children(
                  withStyleX(elementOf(h, "div"), styles.chromeLayer).children(
                    control(styles.closeButton, CLOSE_LABEL, "close", {
                      element: dialog.close(h.button),
                    }),
                    isGallery &&
                      control(
                        [styles.navButton, styles.navPrev],
                        PREVIOUS_LABEL,
                        "chevronLeft",
                        {
                          props: {
                            disabled: !canPrev,
                            focusableWhenDisabled: true,
                          },
                          onPress: step(-1),
                        },
                      ),
                  ),
                  withStyleX(elementOf(h, "div"), styles.mediaGroup).children(
                    withStyleX(
                      elementOf(h, "div"),
                      styles.imageWrapper,
                    ).children(
                      withStyleX(elementOf(h, "div"), [
                        styles.track,
                        styles.drag,
                        styles.slide,
                      ])
                        .attr("data-lightbox-track", "")
                        .onMount(swipe(isZoomed))
                        .children(
                          ...pages,
                          zoom !== undefined &&
                            withStyleX(zoom.button(elementOf(h, "button")), [
                              styles.zoomButton,
                              focusOutlineStyles.focusVisible,
                              styles.zoomButtonFocusInset,
                            ]).attr("aria-label", ZOOM_LABEL),
                        ),
                    ),
                  ),
                  withStyleX(elementOf(h, "div"), styles.chromeLayer).children(
                    isGallery &&
                      control(
                        [styles.navButton, styles.navNext],
                        NEXT_LABEL,
                        "chevronRight",
                        {
                          props: {
                            disabled: !canNext,
                            focusableWhenDisabled: true,
                          },
                          onPress: step(1),
                        },
                      ),
                    isGallery &&
                      Text(h, {
                        as: "div",
                        type: "body",
                        color: "inherit",
                        xstyle: [
                          styles.counter,
                          styles.counterBacking,
                          styles.onDark,
                        ],
                      }).children(
                        `${String(index + 1)} / ${String(items.length)}`,
                      ),
                  ),
                ),
                isGallery &&
                  VisuallyHidden(h, { as: "p" })
                    .attr("aria-live", "polite")
                    .children(position(item, index, items.length)),
                zoom !== undefined &&
                  VisuallyHidden(h, { as: "p" })
                    .attr("aria-live", "polite")
                    .children(
                      zoom.hasZoomChanged &&
                        (isZoomed ? ZOOMED_IN : ZOOMED_OUT),
                    ),
              ),
            ),
          ),
        );
      },
    });
  const viewer = (zoom: ZoomParts<M> | undefined) =>
    Paging(h, {
      key: props.key,
      props: { index, open: props.props.open },
      view: (paging) => dialogView(zoom, paging),
    });
  return props.hasZoom === true
    ? LightboxZoom(h, {
        key: props.key,
        props: {
          item: props.props.open ? `${String(index)}:${item?.src ?? ""}` : "",
          isEnabled: isZoomable,
        },
        view: viewer,
      })
    : viewer(undefined);
};
