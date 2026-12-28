// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Avatar`, its look ported from Astryx 0.7.35 `Avatar/Avatar.tsx`
 * and drawn on the kit's `Avatar`, which loads the image and shows the
 * fallback until it has loaded or when it fails. The styles and the
 * initials are copied, since Astryx keeps them private.
 *
 * The picture is the kit's `props.src`; until it loads, and when it fails,
 * the avatar draws `fallbackSrc`, then the initials of `name`, then a person
 * icon. `fallbackSrc` is a second kit `Avatar`, drawn once `src` has failed.
 * Where Astryx draws a loading `<img>`, the kit draws the fallback, so the
 * initials show until the picture is in, and on the server.
 *
 * A name, `alt` before `name`, makes the avatar an image with that label;
 * without one it is hidden.
 *
 * A static avatar opts into a tooltip so that an avatar inside another
 * control does not add a tab stop. Buttons and links default to the name.
 */

import type { AvatarShape, AvatarSize } from "@astryxdesign/core/Avatar";
import {
  colorVars,
  fontWeightVars,
  radiusVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitAvatar from "effect/ui/kit/Avatar";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import type { AvatarGroupMember } from "./AvatarGroup.ts";
import {
  AvatarStatusDot,
  type AvatarStatusDotProps,
} from "./AvatarStatusDot.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Tooltip, type TooltipTrigger } from "./Tooltip.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";

export type { AvatarShape, AvatarSize } from "@astryxdesign/core/Avatar";

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx`.
const CIRCLE_EDGE_OFFSET_RATIO = (1 - 1 / Math.SQRT2) / 2;
const INITIALS_FONT_SIZE_RATIO = 0.4;
const NAMED_SIZES = { xsm: 20, sm: 24, md: 36, lg: 48, xl: 128 } as const;

export const resolveAvatarSize = (size: AvatarSize): number =>
  typeof size === "number" ? size : NAMED_SIZES[size];

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx`.
export const avatarShapeStyles = stylex.create({
  circle: { "--_avatar-radius": radiusVars["--radius-full"] },
  rounded: { "--_avatar-radius": radiusVars["--radius-element"] },
  square: { "--_avatar-radius": radiusVars["--radius-none"] },
});

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx`. `contents` is the port's:
// the box around `fallbackSrc`'s kit avatar, which draws nothing.
const styles = stylex.create({
  wrapper: {
    position: "relative",
    display: "inline-flex",
    flexShrink: 0,
    borderRadius: "var(--_avatar-radius)",
  },
  content: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    userSelect: "none",
    borderRadius: "var(--_avatar-radius)",
  },
  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  fallback: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    backgroundColor: colorVars["--color-neutral"],
    color: colorVars["--color-text-primary"],
    fontFamily: typographyVars["--font-family-body"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    textTransform: "uppercase",
  },
  loneFallback: {
    color: {
      default: colorVars["--color-text-primary"],
      "@media (forced-colors: active)": "currentColor",
    },
  },
  status: {
    position: "absolute",
  },
  interactive: {
    appearance: "none",
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textDecoration: "none",
    cursor: { default: "pointer", ':is([aria-disabled="true"])': "default" },
  },
  contents: {
    display: "contents",
  },
});

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx`.
const dynamicStyles = stylex.create({
  initials: (quoted: string) => ({
    "::before": {
      content: {
        default: quoted,
        '@supports (content: "a" / "")': `${quoted} / ""`,
      },
    },
  }),
  size: (size: number) => ({
    width: size,
    height: size,
  }),
  fontSize: (size: number) => ({
    fontSize: `${String(size * INITIALS_FONT_SIZE_RATIO)}px`,
  }),
  statusPositionCircle: (size: number) => ({
    bottom: size * CIRCLE_EDGE_OFFSET_RATIO,
    insetInlineEnd: size * CIRCLE_EDGE_OFFSET_RATIO,
    transform: {
      default: "translate(50%, 50%)",
      ':is([dir="rtl"] *)': "translate(-50%, 50%)",
    },
  }),
  statusPositionCorner: {
    bottom: 0,
    insetInlineEnd: 0,
    transform: {
      default: "translate(25%, 25%)",
      ':is([dir="rtl"] *)': "translate(-25%, 25%)",
    },
  },
});

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx`.
const INITIAL_CHARACTER =
  /[\p{L}\p{N}\p{Extended_Pictographic}\p{Regional_Indicator}]/u;
const SEGMENTER = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });

const initialCharacter = (word: string): string => {
  const index = word.search(INITIAL_CHARACTER);
  if (index === -1) return "";
  const first = SEGMENTER.segment(word.slice(index))[Symbol.iterator]().next();
  return first.done === true ? "" : first.value.segment;
};

/** The first and last words' initials, upper-cased: `John Doe` is `JD`. */
const getInitials = (name: string): string => {
  const initials = name
    .trim()
    .split(/\s+/u)
    .map(initialCharacter)
    .filter((initial) => initial !== "");
  const first = initials[0];
  const last = initials.at(-1);
  if (first === undefined || last === undefined) return "";
  return (initials.length === 1 ? first : first + last).toUpperCase();
};

const cssString = (text: string): string =>
  `"${text.replaceAll(/[\\"]/gu, (char) => `\\${char}`).replaceAll("\n", String.raw`\a `)}"`;

const meaningful = (value: string | undefined): string | undefined =>
  value !== undefined && value.trim() !== "" ? value : undefined;

// Copied from Astryx 0.7.35 `Avatar/Avatar.tsx` and
// `Avatar/avatarRing.stylex.ts`.
const groupStyles = stylex.create({
  ring: {
    borderWidth: "2px",
    borderStyle: "solid",
    borderColor: colorVars["--color-background-surface"],
    backgroundColor: colorVars["--color-background-surface"],
    boxSizing: "content-box",
  },
  overlap: {
    marginInlineStart: "var(--_avatar-group-overlap)",
  },
});

/** The props that draw the avatar, with Astryx's names. */
export interface AvatarLookProps<M> {
  /** Drawn when `props.src` fails, before the initials. */
  readonly fallbackSrc?: string | undefined;
  /** Gives the initials, and the label when `alt` is left out. */
  readonly name?: string | undefined;
  /** The avatar's label. */
  readonly alt?: string | undefined;
  /** `md` by default: `xsm` 20, `sm` 24, `md` 36, `lg` 48, `xl` 128 pixels. */
  readonly size?: AvatarSize | undefined;
  /** `circle` by default. */
  readonly shape?: AvatarShape | undefined;
  /** Drawn at the bottom end corner, such as a status dot. */
  readonly status?: View.Input<M> | { readonly dot: AvatarStatusDotProps<M> };
  /** A custom explanation, or true for the name. Defaults on for links and buttons. */
  readonly tooltip?: string | boolean | undefined;
  /** The destination of a link avatar. */
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  /** StyleX styles merged after the avatar's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's options. */
export interface AvatarBehaviorProps<M = never> {
  /** A press message on a link or a standalone button. */
  readonly onPress?: NonNullable<
    Parameters<typeof KitButton.Button<M>>[1]
  >["onPress"];
  /** Names the instance under its parent; two avatars there each need one. */
  readonly key?: string | undefined;
  /** The kit's `AvatarProps`: `src` and the image's other attributes, and `fallbackDelay`. */
  readonly props?: KitAvatar.AvatarProps | undefined;
  /**
   * The `AvatarGroup` the avatar sits in, which its members callback hands
   * over: the avatar takes the group's size and shape over its own.
   */
  readonly avatarGroup?: AvatarGroupMember | undefined;
}

export type AvatarProps<M> = AvatarLookProps<M> & AvatarBehaviorProps<M>;

export const AvatarOmittedProps = {
  src: { rule: "kit-owns-it", reason: "The kit's `props.src`." },
  as: { rule: "react-runtime", reason: "A React link component." },
  onClick: { rule: "kit-owns-it", reason: "The kit button's onPress." },
} satisfies OmittedProps;

/** A picture, optionally a link or button. A status.dot label joins its name. */
export const Avatar = <M>(h: Html.H<M>, props: AvatarProps<M>) => {
  const group = props.avatarGroup;
  const size = group?.size ?? props.size ?? "md";
  const shape = group?.shape ?? props.shape ?? "circle";
  const loneFallback = group === undefined && styles.loneFallback;
  const pixels = resolveAvatarSize(size);
  const name = meaningful(props.name);
  const isDot =
    typeof props.status === "object" &&
    props.status !== null &&
    "dot" in props.status;
  const statusLabel = isDot ? meaningful(props.status.dot.label) : undefined;
  const person = meaningful(props.alt) ?? name;
  const label =
    person && statusLabel
      ? `${person}, ${statusLabel}`
      : (person ?? statusLabel);
  const tipKey = `avatar:${props.key ?? ""}`;
  const interactive = props.href !== undefined || props.onPress !== undefined;
  const tip =
    typeof props.tooltip === "string"
      ? meaningful(props.tooltip)
      : (props.tooltip ?? interactive)
        ? name
        : undefined;
  const dress = <B extends Styled<B>>(element: B) =>
    withStyleX(withThemeProps(element, "avatar", { size, shape }), [
      styles.wrapper,
      dynamicStyles.size(pixels),
      interactive && styles.interactive,
      (interactive || tip !== undefined) && focusOutlineStyles.focusVisible,
      group !== undefined && [groupStyles.ring, groupStyles.overlap],
      avatarShapeStyles[shape],
      props.xstyle,
    ]);
  const initials = name === undefined ? "" : getInitials(name);
  const span = (styled: stylex.StyleXArray<unknown>): ElementOf<M, "span"> =>
    withStyleX(elementOf(h, "span"), styled);
  const fallback = (element: ElementOf<M, "span">) => {
    const plate = withThemeProps(element, "avatar-fallback", { size });
    return initials === ""
      ? withStyleX(plate, [styles.fallback, loneFallback]).children(
          h.svg
            .attrs({
              width: String(pixels * 0.6),
              height: String(pixels * 0.6),
              viewBox: "0 0 24 24",
              fill: "currentColor",
              "aria-hidden": "true",
            })
            .children(
              h.path.attr(
                "d",
                "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
              ),
            ),
        )
      : withStyleX(plate, [
          styles.fallback,
          loneFallback,
          dynamicStyles.fontSize(pixels),
          dynamicStyles.initials(cssString(initials)),
        ]);
  };
  const img = withStyleX(h.img, styles.image).attr("alt", "");
  const status = isDot
    ? AvatarStatusDot(h, { ...props.status.dot, label: undefined }, pixels)
    : props.status;
  const picture = KitAvatar.Avatar(h, {
    key: props.key,
    props: props.props ?? {},
    view: (avatar) => {
      const root = avatar.root(elementOf(h, "span"));
      const shell = interactive
        ? withStyleX(root, styles.contents).attr("aria-hidden", "true")
        : dress(root)
            .attr("role", label === undefined ? "presentation" : "img")
            .attr("aria-label", label)
            .attr("aria-hidden", label === undefined ? "true" : undefined)
            .attr(
              "aria-description",
              typeof props.tooltip === "string" ? tip : undefined,
            )
            .attr("tabindex", tip && label && !group ? "0" : undefined)
            .attr("id", tip ? h.id("avatar", props.key) : undefined);
      return shell.children(
        span(styles.content).children(
          avatar.image(img),
          props.fallbackSrc !== undefined &&
            avatar.imageLoadingStatus === "error"
            ? avatar.fallback(span(styles.contents))?.children(
                KitAvatar.Avatar(h, {
                  key: "fallback-src",
                  props: { src: props.fallbackSrc },
                  view: (second) =>
                    second
                      .root(span(styles.contents))
                      .children(
                        second.image(img),
                        second.fallback(fallback(elementOf(h, "span"))),
                      ),
                }),
              )
            : avatar.fallback(fallback(elementOf(h, "span"))),
        ),
        isRenderable(status) &&
          span([
            styles.status,
            shape === "circle"
              ? dynamicStyles.statusPositionCircle(pixels)
              : dynamicStyles.statusPositionCorner,
          ]).children(status),
        !interactive &&
          tip !== undefined &&
          TruncateTooltip(h, {
            key: tipKey,
            props: { side: "top", text: tip },
          }),
      );
    },
  });
  if (!interactive) return picture;
  const control = (trigger?: TooltipTrigger) => {
    if (props.href !== undefined) {
      const link = elementOf(h, "a")
        .attr("href", props.href)
        .attr("target", props.target)
        .attr("rel", props.rel);
      const anchor =
        props.onPress === undefined ? link : link.on("click", props.onPress);
      const item = group?.link?.(anchor) ?? anchor;
      return dress(trigger ? trigger(item) : item)
        .attr("aria-label", label)
        .children(picture);
    }
    const button = elementOf(h, "button");
    const item = group?.button?.(button) ?? button;
    return KitButton.Button(h, {
      element: dress(trigger ? trigger(item) : item)
        .attr("aria-label", label)
        .children(picture),
      onPress: props.onPress,
    });
  };
  return tip === undefined
    ? control()
    : Tooltip(h, {
        key: tipKey,
        content: tip,
        props: { describesTrigger: typeof props.tooltip === "string" },
        view: ({ trigger }) => control(trigger),
      });
};
