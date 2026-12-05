// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Thumbnail`, ported from Astryx 0.7.19 `Thumbnail/Thumbnail.tsx`:
 * a 64px square picture in an inset border, or Astryx's image placeholder
 * without `src`. The styles and the placeholder glyph are copied, since
 * Astryx keeps them private.
 *
 * The thumbnail is a group named by `label` and `alt`, as Astryx names it.
 * Without `alt` the picture is decorative and hidden.
 *
 * Left out: the tooltip that shows `label` on hover, since the kit's tooltip
 * triggers only on a button or a link; the placeholder after a picture fails
 * to load, which needs a Model to hold the failed `src`; the open button,
 * the remove button, the loading skeleton and upload overlay, and the
 * disabled look.
 */

import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  classOf,
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.19 `Thumbnail/Thumbnail.tsx`.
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
});

// Copied from Astryx 0.7.19 `Thumbnail/Thumbnail.tsx`'s `ImagePlaceholder`.
const PLACEHOLDER_PATH =
  "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2M8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-5.5z";

export interface ThumbnailProps {
  /** The picture's URL. Without it, the thumbnail draws a placeholder. */
  readonly src?: string | undefined;
  /** The picture's alt text. Without it, the picture is decorative. */
  readonly alt?: string | undefined;
  /** The thumbnail's name, such as a file name. Not drawn. */
  readonly label?: string | undefined;
  /** StyleX styles merged after the thumbnail's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ThumbnailOmittedProps = {
  onClick: {
    rule: "out-of-scope",
    reason: "The open button and its press overlay are not ported.",
  },
  onRemove: {
    rule: "out-of-scope",
    reason: "The overlaid remove button is not ported.",
  },
  showRemoveOn: {
    rule: "out-of-scope",
    reason: "It reveals the remove button, which is not ported.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "The loading skeleton and upload overlay are not ported.",
  },
  isDisabled: {
    rule: "out-of-scope",
    reason: "It dims the open and remove buttons, which are not ported.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

/** Astryx's accessible name: `label` and `alt`, either, or "Thumbnail". */
const accessibleName = (props: ThumbnailProps): string =>
  props.label !== undefined && props.label !== "" && props.alt
    ? `${props.label} — ${props.alt}`
    : (props.label ?? props.alt ?? "Thumbnail");

/**
 * A square preview of a picture. Returns the group's builder with its
 * content drawn. Chain attributes and handlers on it, not children.
 */
export const Thumbnail = <M>(h: Html.H<M>, props: ThumbnailProps = {}) => {
  const { src, alt } = props;
  const isDecorative = alt === undefined || alt === "";
  return withStyleX(withThemeProps(elementOf(h, "div"), "thumbnail", {}), [
    styles.root,
    props.xstyle,
  ])
    .attrs({ role: "group", "aria-label": accessibleName(props) })
    .children(
      withStyleX(elementOf(h, "div"), [styles.imageContainer]).children(
        src === undefined
          ? withStyleX(elementOf(h, "div"), [styles.placeholder]).children(
              h.svg
                .attrs({
                  width: "24",
                  height: "24",
                  viewBox: "0 0 24 24",
                  fill: "currentColor",
                  "aria-hidden": "true",
                })
                .children(h.path.attr("d", PLACEHOLDER_PATH)),
            )
          : [
              h.img.class(classOf([styles.image])).attrs(
                isDecorative
                  ? {
                      src,
                      alt: "",
                      role: "presentation",
                      "aria-hidden": "true",
                    }
                  : { src, alt },
              ),
              withStyleX(elementOf(h, "div"), [styles.insetBorder]),
            ],
      ),
    );
};
