// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `AvatarGroup` and `AvatarGroupOverflow`, ported from Astryx 0.7.35
 * `AvatarGroup/AvatarGroup.tsx` and `AvatarGroup/AvatarGroupOverflow.tsx`:
 * avatars that overlap in a row, and the "+N" that ends it. The styles are
 * copied, since Astryx keeps them private.
 *
 * Astryx's avatars read their group from React context. Here `AvatarGroup`
 * hands its members callback an `AvatarGroupMember`, which each `Avatar` and
 * the `AvatarGroupOverflow` take as `avatarGroup`.
 *
 * AvatarGroupToolbar uses the kit's toolbar role and arrow navigation for
 * interactive members.
 */

import type { AvatarShape, AvatarSize } from "@astryxdesign/core/Avatar";
import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as KitToolbar from "effect/ui/kit/Toolbar";
import type * as View from "effect/ui/View";

import { avatarShapeStyles, resolveAvatarSize } from "./Avatar.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { keyboardHint } from "./keyboardHint.ts";
import { LOCALE } from "./locale.ts";
import { PressFeedback } from "./pressFeedback.ts";

// Copied from Astryx 0.7.35 `AvatarGroup/AvatarGroup.tsx` and
// `AvatarGroup/AvatarGroupOverflow.tsx`.
const OVERLAP_RATIO = 0.25;
const BORDER_WIDTH = 2;
const OVERFLOW_FONT_RATIO = 0.35;

const NUMBER = new Intl.NumberFormat(LOCALE);

// Copied from Astryx 0.7.35 `AvatarGroup/AvatarGroup.tsx`.
const groupStyles = stylex.create({
  root: {
    display: "inline-flex",
    alignItems: "center",
    paddingInlineStart: {
      default: "calc(-1 * var(--_avatar-group-overlap))",
      ":empty": 0,
    },
  },
  overlap: (offset: number) => ({
    "--_avatar-group-overlap": `${String(offset)}px`,
  }),
});

// Copied from Astryx 0.7.35 `AvatarGroup/AvatarGroupOverflow.tsx`.
const overflowStyles = stylex.create({
  base: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "var(--_avatar-radius)",
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-secondary"],
    fontFamily: typographyVars["--font-family-body"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    userSelect: "none",
    borderWidth: BORDER_WIDTH,
    borderStyle: "solid",
    borderColor: colorVars["--color-background-surface"],
    boxSizing: "border-box",
    paddingInline: spacingVars["--spacing-2"],
    backgroundImage: `linear-gradient(${colorVars["--color-neutral"]}, ${colorVars["--color-neutral"]})`,
  },
  button: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    paddingBlock: 0,
  },
  overlap: {
    marginInlineStart: "var(--_avatar-group-overlap)",
  },
  size: (size: number) => ({
    minWidth: size + BORDER_WIDTH * 2,
    height: size + BORDER_WIDTH * 2,
  }),
  fontSize: (size: number) => ({
    fontSize: `max(${typeScaleVars["--text-supporting-size"]}, ${String(size * OVERFLOW_FONT_RATIO)}px)`,
    lineHeight: typeScaleVars["--text-supporting-leading"],
  }),
});

/** The look a group gives its members, which they take as `avatarGroup`. */
export interface AvatarGroupMember {
  readonly size: AvatarSize;
  readonly shape: AvatarShape;
  readonly button?: <M>(
    element: ElementOf<M, "button">,
  ) => ElementOf<M, "button">;
  readonly link?: <M>(element: ElementOf<M, "a">) => ElementOf<M, "a">;
}

/** The props that draw the group, with Astryx's names and values. */
export interface AvatarGroupProps {
  /** Every member's size, over its own; `md` by default. */
  readonly size?: AvatarSize | undefined;
  /** Every member's shape, over its own; `circle` by default. */
  readonly shape?: AvatarShape | undefined;
  /** StyleX styles merged after the group's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const AvatarGroupOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "Avatars that read the group from context; the third argument draws them.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * Avatars overlapping in a row. `members` draws them, each given the group as
 * its `avatarGroup`: slice the list to the avatars you want, and end with an
 * `AvatarGroupOverflow` for the rest. Returns the group's `<div>`, whose
 * `aria-label` is "Avatars" until the caller chains its own.
 */
export const AvatarGroup = <M, R = never>(
  h: Html.H<M>,
  props: AvatarGroupProps,
  members: (group: AvatarGroupMember) => View.Children<M, R>,
): ElementOf<M, "div", R> => {
  const size = props.size ?? "md";
  const shape = props.shape ?? "circle";
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "avatar-group", { size, shape }),
    [
      groupStyles.root,
      groupStyles.overlap(-Math.round(resolveAvatarSize(size) * OVERLAP_RATIO)),
      props.xstyle,
    ],
  )
    .attr("role", "group")
    .attr("aria-label", "Avatars")
    .children(members({ size, shape }));
};

/** List only buttons and links in items. Static images stay out of the arrow order. */
export const AvatarGroupToolbar = <M, R = never>(
  h: Html.H<M>,
  options: AvatarGroupProps & {
    readonly key?: string | undefined;
    readonly label: string;
    readonly props: Pick<KitToolbar.ToolbarProps, "items">;
  },
  members: (
    member: (value: string) => AvatarGroupMember,
  ) => View.Children<M, R>,
) =>
  KitToolbar.Toolbar(h, {
    key: options.key,
    props: options.props,
    view: (toolbar) =>
      toolbar
        .root(
          AvatarGroup(h, options, (group) => [
            ...members((value) => ({
              ...group,
              button: (element) => toolbar.button({ element, value }),
              link: (element) => toolbar.link({ element, value }),
            })),
            options.props.items.length > 0 && keyboardHint(h, "horizontal"),
          ]),
        )
        .attr("aria-label", options.label)
        .attr(
          "aria-description",
          options.props.items.length > 0
            ? "Use arrow keys to move between avatars"
            : undefined,
        ),
  });

/** The props that draw the indicator, with Astryx's names. */
export interface AvatarGroupOverflowLookProps<M> {
  /** How many avatars are not drawn; below zero counts as zero. */
  readonly count: number;
  /** Drawn in place of "+N". */
  readonly children?: View.Input<M>;
  /** StyleX styles merged after the indicator's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/** The group, and what makes the indicator a button. */
export type AvatarGroupOverflowBehaviorProps<M> = {
  /** What `AvatarGroup` hands its members callback. */
  readonly avatarGroup: AvatarGroupMember;
} & (
  | {
      /** Sent when the indicator is pressed; makes it a button. */
      readonly onPress?: KitButtonOptions<M>["onPress"];
      readonly element?: undefined;
    }
  | {
      /**
       * The `<button>` a kit part made from the caller's `h.button`, such as
       * a `Popover`'s `trigger`, which owns its press.
       */
      readonly element: ElementOf<M, "button">;
      readonly onPress?: undefined;
    }
);

export type AvatarGroupOverflowProps<M> = AvatarGroupOverflowLookProps<M> &
  AvatarGroupOverflowBehaviorProps<M>;

export const AvatarGroupOverflowOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * The "+N" that ends an `AvatarGroup`, named "N more": an image, or a button
 * with `onPress` or `element`.
 */
export const AvatarGroupOverflow = <M>(
  h: Html.H<M>,
  props: AvatarGroupOverflowProps<M>,
): ElementOf<M, "span"> | ElementOf<M, "button"> => {
  const { size, shape } = props.avatarGroup;
  const pixels = resolveAvatarSize(size);
  const count = Math.max(0, props.count);
  const content = props.children ?? `+${String(count)}`;
  const dress = <B extends Styled<B>>(
    element: B,
    button: stylex.StyleXArray<unknown>,
  ): B =>
    withStyleX(
      withThemeProps(element, "avatar-group-overflow", { size, shape }),
      [
        overflowStyles.base,
        button,
        overflowStyles.overlap,
        overflowStyles.size(pixels),
        overflowStyles.fontSize(pixels),
        avatarShapeStyles[shape],
        props.xstyle,
      ],
    );
  const label = `${NUMBER.format(count)} more`;
  if (props.element === undefined && props.onPress === undefined)
    return dress(elementOf(h, "span"), undefined)
      .attr("role", "img")
      .attr("aria-label", label)
      .children(content);
  const element = props.element ?? elementOf(h, "button");
  const button = dress(props.avatarGroup.button?.(element) ?? element, [
    focusOutlineStyles.focusVisible,
    overflowStyles.button,
    interactionOverlayStyles.backgroundImageOnNeutral,
  ])
    .attr("aria-label", label)
    .onMount(PressFeedback())
    .children(content);
  return props.element === undefined
    ? KitButton.Button(h, { element: button, onPress: props.onPress })
    : button;
};
