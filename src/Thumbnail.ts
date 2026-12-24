// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Thumbnail`, ported from Astryx 0.7.23 `Thumbnail/Thumbnail.tsx`:
 * a 64px square picture in an inset border, Astryx's image placeholder
 * without `src` or once the picture fails to load, and a pulsing skeleton
 * while `isLoading` has no `src`. The styles, the placeholder glyph, the
 * skeleton's look (`Skeleton/Skeleton.tsx`) and the hover reveal
 * (`hooks/containerReveal.stylex.ts`) are copied, since Astryx keeps them
 * private.
 *
 * The thumbnail is a group named by `label` and `alt`, as Astryx names it.
 * Without `alt` the picture is decorative and hidden.
 *
 * The `<img>` is drawn from the first render, on the server too. As
 * Astryx does, the thumbnail holds the `src` that failed in its own Model,
 * so a changed `src` gets a fresh load. A mount reads each `src` with
 * `decode()`, which settles whether the picture failed before the page
 * hydrated or after, since Effect UI's `<img>` has no `error` event. A
 * thumbnail with a `src`, or with `onPress` and `label`, holds an instance,
 * keyed by its `key`, else its `src`, else its `label`, so two under one
 * parent that share all three need distinct `key`s.
 *
 * `onPress` makes the picture the kit's `Button`, named "Open …", with
 * Astryx's hover overlay; it stays focusable and inert while `isLoading` or
 * `isDisabled`. `onRemove` draws the overlaid remove button, which `hover`
 * reveals on hover and keyboard focus and shows under a coarse pointer.
 * `isDisabled` dims the thumbnail and makes both buttons inert. With
 * `onPress`, `label` is the open button's tooltip, which the kit can trigger
 * there.
 *
 * Left out: the tooltip without `onPress`, since the kit's tooltip triggers
 * only on a button or a link; the touch press that Astryx's press controller
 * paints; the announcement that the upload started, which the kit asks the
 * caller to make in a `role="status"` element; the skeleton's staggered
 * start, which Astryx's `Thumbnail` never sets.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  classOf,
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";
import { Tooltip } from "./Tooltip.ts";

// Copied from Astryx 0.7.23 `Thumbnail/Thumbnail.tsx`, without the press
// controller's arms. The remove button's `opacity` is the port's: Astryx's
// `Button` dims only for its own `isDisabled`, not for the `aria-disabled`
// the thumbnail gives it, so it keeps its scrim inside the dimmed thumbnail.
// `contents` is the port's: the picture's box, which draws nothing and
// passes the corner radius on to the layers inside it.
const styles = stylex.create({
  root: {
    position: "relative",
    display: "inline-flex",
    flexDirection: "column",
    width: 64,
    flexShrink: 0,
    isolation: "isolate",
  },
  imageContainer: {
    position: "relative",
    width: "100%",
    aspectRatio: "1",
    borderRadius: radiusVars["--radius-element"],
    overflow: "hidden",
    backgroundColor: colorVars["--color-neutral"],
  },
  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
  insetBorder: {
    position: "absolute",
    inset: 0,
    borderRadius: "inherit",
    boxShadow: `inset 0 0 0 1px ${colorVars["--color-border"]}`,
    pointerEvents: "none",
  },
  placeholder: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    color: colorVars["--color-icon-secondary"],
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  overlay: {
    "--_press-overlay": {
      default: "transparent",
      ':where(:not(:disabled,[aria-disabled="true"]))': {
        default: null,
        ":active": {
          default: colorVars["--color-overlay-pressed"],
          "@media (pointer: coarse)": "transparent",
        },
        "@media (hover: hover)": {
          default: null,
          ':hover:where(:not(:disabled,[aria-disabled="true"]))':
            colorVars["--color-overlay-hover"],
          ":active": colorVars["--color-overlay-pressed"],
        },
      },
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: "inherit",
      pointerEvents: "none",
      transitionProperty: {
        default: "background-color",
        "@media (prefers-reduced-motion: reduce) and (pointer: coarse)":
          "opacity",
      },
      transitionDuration: {
        default: durationVars["--duration-fast"],
        "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))":
          "0s",
        "@media (prefers-reduced-motion: reduce) and (pointer: coarse)": `min(${durationVars["--duration-exit"]}, 200ms)`,
      },
      transitionTimingFunction: {
        default: easeVars["--ease-standard"],
        "@media (prefers-reduced-motion: reduce) and (pointer: coarse)":
          easeVars["--ease-exit"],
      },
      backgroundColor: "var(--_press-overlay)",
    },
  },
  interactiveButton: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    display: "block",
    width: "100%",
    height: "100%",
    borderRadius: radiusVars["--radius-element"],
    overflow: "hidden",
  },
  removeSlot: {
    position: "absolute",
    top: spacingVars["--spacing-1"],
    insetInlineEnd: spacingVars["--spacing-1"],
    zIndex: 1,
    lineHeight: 0,
  },
  removeButtonOverrides: {
    "--_button-radius": `calc(${radiusVars["--radius-element"]} - ${spacingVars["--spacing-1"]})`,
    position: "relative",
    height: 20,
    minWidth: 20,
    opacity: 1,
    backgroundColor: colorVars["--color-overlay"],
    color: colorVars["--color-on-dark"],
    "--_thumbnail-hit-inset": {
      default: "0px",
      "@media (pointer: coarse)": "-2px",
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: "var(--_thumbnail-hit-inset)",
    },
  },
  disabled: {
    opacity: 0.5,
    pointerEvents: "none",
  },
  uploadOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colorVars["--color-overlay"],
    borderRadius: "inherit",
    zIndex: 1,
    lineHeight: 0,
  },
  contents: {
    display: "contents",
    borderRadius: "inherit",
  },
});

// Copied from Astryx 0.7.23 `Skeleton/Skeleton.tsx`: a skeleton filling its
// box at `radius={2}` and index 0. `display` is the port's, whose skeleton is
// a `<span>` where Astryx draws a `<div>`.
const skeletonFade = stylex.keyframes({
  "0%": { opacity: 0.25 },
  "9.99%": { opacity: 0.25 },
  "10%": { opacity: 0.325 },
  "19.99%": { opacity: 0.325 },
  "20%": { opacity: 0.4 },
  "29.99%": { opacity: 0.4 },
  "30%": { opacity: 0.475 },
  "39.99%": { opacity: 0.475 },
  "40%": { opacity: 0.55 },
  "49.99%": { opacity: 0.55 },
  "50%": { opacity: 0.625 },
  "59.99%": { opacity: 0.625 },
  "60%": { opacity: 0.7 },
  "69.99%": { opacity: 0.7 },
  "70%": { opacity: 0.775 },
  "79.99%": { opacity: 0.775 },
  "80%": { opacity: 0.85 },
  "89.99%": { opacity: 0.85 },
  "90%": { opacity: 0.925 },
  "100%": { opacity: 0.925 },
});

const skeletonStyles = stylex.create({
  root: {
    backgroundColor: {
      default: colorVars["--color-skeleton"],
      "@media (prefers-contrast: more)": `color-mix(in srgb, ${colorVars["--color-skeleton"]}, ${colorVars["--color-text-primary"]} 30%)`,
      "@media (forced-colors: active)": "GrayText",
    },
    opacity: {
      default: 0.25,
      "@media (forced-colors: active)": 1,
    },
    animationDirection: "alternate",
    animationDuration: `var(--_astryx-pre-tempo-duration-medium-max, ${durationVars["--duration-medium-max"]})`,
    animationIterationCount: "infinite",
    animationName: {
      default: skeletonFade,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationTimingFunction: "linear",
    borderRadius: radiusVars["--radius-element"],
    display: "block",
    width: "100%",
    height: "100%",
    animationDelay: "1000ms",
  },
});

// Copied from Astryx 0.7.23 `hooks/containerReveal.stylex.ts`: the container
// properties the layout-preserved reveal reads, and that reveal.
const revealStyles = stylex.create({
  container: {
    "--_hover-delay": "0s",
    "--_reveal-opacity": {
      default: 0,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": 1,
      },
      ":focus-within": 1,
      "@media (pointer: coarse)": 1,
    },
    "--_fade-delay": {
      default: "0s",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": "var(--_hover-delay, 0s)",
      },
      ":focus-within": "0s",
      "@media (pointer: coarse)": "0s",
    },
  },
  contentLayoutPreserved: {
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionDelay: "var(--_fade-delay, 0s)",
    opacity: "var(--_reveal-opacity, 1)",
  },
});

// Copied from Astryx 0.7.23 `Thumbnail/Thumbnail.tsx`'s `ImagePlaceholder`.
const PLACEHOLDER_PATH =
  "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2M8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-5.5z";

/** The props that draw the thumbnail, with Astryx's names. */
export interface ThumbnailLookProps {
  /** The picture's URL. Without it, the thumbnail draws a placeholder. */
  readonly src?: string | undefined;
  /** The picture's alt text. Without it, the picture is decorative. */
  readonly alt?: string | undefined;
  /** The thumbnail's name, such as a file name; the open button's tooltip. */
  readonly label?: string | undefined;
  /** A skeleton without `src`; with it, a spinner over the picture. */
  readonly isLoading?: boolean | undefined;
  /** Dims the thumbnail and makes its buttons inert. */
  readonly isDisabled?: boolean | undefined;
  /** `hover` by default: the remove button shows on hover and focus. */
  readonly showRemoveOn?: "always" | "hover" | undefined;
  /** StyleX styles merged after the thumbnail's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The instance's key, and the kit's messages for the open and remove buttons. */
export interface ThumbnailBehaviorProps<M> {
  /**
   * Names the instance under its parent, in place of `src`, then `label`.
   * Two thumbnails there with the same `src` and `label` each need one.
   */
  readonly key?: string | undefined;
  /** Sent when the picture is pressed; makes it the open button. */
  readonly onPress?: M | undefined;
  /** Sent when the remove button is pressed; draws the remove button. */
  readonly onRemove?: M | undefined;
}

export type ThumbnailProps<M> = ThumbnailLookProps & ThumbnailBehaviorProps<M>;

export const ThumbnailOmittedProps = {
  onClick: {
    rule: "kit-owns-it",
    reason: "The open button's kit `onPress`.",
  },
  onRemove: {
    rule: "kit-owns-it",
    reason: "The remove button's kit `onPress`, a message.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

/** Astryx's accessible name: `label` and `alt`, either, or "Thumbnail". */
const accessibleName = (props: ThumbnailLookProps): string =>
  props.label !== undefined && props.label !== "" && props.alt
    ? `${props.label} — ${props.alt}`
    : (props.label ?? props.alt ?? "Thumbnail");

/** Astryx's `ImagePlaceholder`, in a box that centers it. */
const placeholder = <M>(h: Html.H<M>) =>
  withStyleX(elementOf(h, "span"), styles.placeholder).children(
    h.svg
      .attrs({
        width: "24",
        height: "24",
        viewBox: "0 0 24 24",
        fill: "currentColor",
        "aria-hidden": "true",
      })
      .children(h.path.attr("d", PLACEHOLDER_PATH)),
  );

/** Reports each `src` of the `<img>` that fails to load or decode. */
const WatchImage = Mount.makeStream(
  "Thumbnail.WatchImage",
  { args: { src: Schema.String } },
  (img: HTMLImageElement, _args, changes) =>
    changes.pipe(
      Stream.mapEffect(({ src }) =>
        Effect.promise(() =>
          img.decode().then(
            () => undefined,
            () => src,
          ),
        ),
      ),
      Stream.filter((src): src is string => src !== undefined),
    ),
);

const PictureMessage = UiSchema.TaggedEnum({
  FailedImage: { src: Schema.String },
});

/**
 * The picture and its inset border, or the placeholder once `src` has
 * failed. `alt` is empty for a decorative picture.
 */
const Picture = Html.component({
  name: "AstryxThumbnailPicture",
  props: Schema.Struct({ src: Schema.String, alt: Schema.String }),
  model: Schema.Struct({ failedSrc: Schema.NullOr(Schema.String) }),
  message: PictureMessage,
  restore: false,
}).make({
  init: () => ({ failedSrc: null }),
  update: {
    FailedImage: ($, { src }) => $.evolve({ failedSrc: () => src }),
  },
  view: (h, model) => {
    const { src, alt } = h.props;
    if (model.failedSrc === src) return placeholder(h);
    return withStyleX(elementOf(h, "span"), styles.contents).children(
      h.img
        .class(classOf(styles.image))
        .attrs(
          alt === ""
            ? { src, alt, role: "presentation", "aria-hidden": "true" }
            : { src, alt },
        )
        .onMount(
          WatchImage({ src }).pipe(
            Mount.map((failed) => PictureMessage.FailedImage({ src: failed })),
          ),
        ),
      withStyleX(elementOf(h, "span"), styles.insetBorder),
    );
  },
});

/**
 * A square preview of a picture. Returns the group's builder with its
 * content drawn. Chain attributes on it, not children.
 */
export const Thumbnail = <M>(h: Html.H<M>, props: ThumbnailProps<M> = {}) => {
  const { src, alt, label, onPress, onRemove } = props;
  const isLoading = props.isLoading === true;
  const isDisabled = props.isDisabled === true;
  const hasSrc = src !== undefined;
  const isInteractive = onPress !== undefined && !isDisabled && !isLoading;
  const isHoverReveal =
    onRemove !== undefined && props.showRemoveOn !== "always";
  const name = accessibleName(props);
  const instanceKey = `thumbnail:${props.key ?? src ?? label ?? ""}`;
  const isDecorative = alt === undefined || alt === "";
  const span = (style: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), style);

  const openButton = (imageContent: View.Children<M, never>) => {
    const element = withStyleX(elementOf(h, "button"), [
      focusOutlineStyles.suppressed,
      styles.interactiveButton,
    ]).attr("aria-label", `Open ${name}`);
    const draw = (button: typeof element) =>
      KitButton.Button(h, {
        element: button,
        props: isInteractive
          ? undefined
          : { disabled: true, focusableWhenDisabled: true },
        onPress,
      }).children(imageContent);
    return label === undefined
      ? draw(element)
      : Tooltip(h, {
          key: instanceKey,
          content: label,
          view: (tooltip) => draw(tooltip.trigger(element)),
        });
  };

  const removeButton =
    onRemove !== undefined &&
    span([
      styles.removeSlot,
      isHoverReveal && revealStyles.contentLayoutPreserved,
    ])
      .key("remove")
      .children(
        Button(h, {
          label: `Remove ${name}`,
          icon: Icon(h, { icon: "close", size: "xsm" }),
          variant: "secondary",
          size: "sm",
          isIconOnly: true,
          props: isDisabled
            ? { disabled: true, focusableWhenDisabled: true }
            : undefined,
          onPress: onRemove,
          xstyle: styles.removeButtonOverrides,
        }),
      );

  const imageContent = [
    hasSrc &&
      Picture(h, {
        key: instanceKey,
        props: { src, alt: isDecorative ? "" : alt },
      }),
    isLoading &&
      !hasSrc &&
      span(skeletonStyles.root).attr("aria-hidden", "true"),
    !isLoading && !hasSrc && placeholder(h),
  ];

  return withStyleX(withThemeProps(elementOf(h, "div"), "thumbnail", {}), [
    styles.root,
    isDisabled && styles.disabled,
    props.xstyle,
  ])
    .attrs({ role: "group", "aria-label": name })
    .children(
      withStyleX(elementOf(h, "div"), [
        focusOutlineStyles.focusWithin,
        styles.imageContainer,
        isInteractive && styles.interactive,
        isInteractive && styles.overlay,
        isHoverReveal && revealStyles.container,
      ]).children(
        ...(onPress === undefined ? imageContent : [openButton(imageContent)]),
        isLoading &&
          hasSrc &&
          span(styles.uploadOverlay)
            .attr("aria-hidden", "true")
            .children(Spinner(h, { size: "sm", shade: "onMedia" })),
        removeButton,
      ),
    );
};
