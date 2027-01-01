// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's comment marker with the kit's Button and Tooltip. The host
 * positions the pin and owns the thread it opens.
 */

import {
  borderVars,
  colorVars,
  focusVars,
  fontWeightVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";

import { Avatar } from "./Avatar.ts";
import { AvatarGroup, AvatarGroupOverflow } from "./AvatarGroup.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { StatusDot } from "./StatusDot.ts";
import { Tooltip } from "./Tooltip.ts";

// Copied from Astryx 0.7.35 CommentPin/CommentPin.tsx.
const styles = stylex.create({
  root: {
    appearance: "none",
    boxSizing: "border-box",
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    verticalAlign: "middle",
    transformOrigin: {
      default: "left bottom",
      ':is([dir="rtl"] *)': "right bottom",
    },
    margin: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: "transparent",
    borderEndStartRadius: "2px",
    backgroundColor: colorVars["--color-background-popover"],
    backgroundImage: "none",
    boxShadow: shadowVars["--shadow-med"],
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    whiteSpace: "nowrap",
    userSelect: "none",
  },
  withCount: {
    justifyContent: "flex-start",
    gap: spacingVars["--spacing-1"],
  },
  highlighted: {
    forcedColorAdjust: "none",
    borderColor: {
      default: "transparent",
      "@media (forced-colors: active)": "Highlight",
    },
    backgroundColor: {
      default: colorVars["--color-background-popover"],
      "@media (forced-colors: active)": "Highlight",
    },
    boxShadow: {
      default: `0 0 0 2px ${colorVars["--color-accent"]}, ${shadowVars["--shadow-med"]}`,
      "@media (forced-colors: active)": "none",
    },
    color: {
      default: colorVars["--color-text-secondary"],
      "@media (forced-colors: active)": "HighlightText",
    },
    outlineColor: {
      default: null,
      ":focus-visible": {
        default: focusVars["--focus-outline-color"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
  disabled: {
    cursor: "default",
    opacity: {
      default: 0.5,
      "@media (forced-colors: active)": 1,
    },
  },
  disabledUnhighlighted: {
    borderColor: {
      default: "transparent",
      "@media (forced-colors: active)": "GrayText",
    },
    color: {
      default: colorVars["--color-text-secondary"],
      "@media (forced-colors: active)": "GrayText",
    },
  },
  avatarRail: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
  },
  groupedRail: {
    marginInlineStart: `-2px`,
  },
  overflowCircle: {
    paddingInline: 0,
  },
  trailing: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    paddingInlineEnd: spacingVars["--spacing-1"],
  },
  count: {
    color: "inherit",
    fontVariantNumeric: "tabular-nums",
  },
  unreadDot: {
    forcedColorAdjust: "none",
    color: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "inherit",
    },
    backgroundColor: {
      default: colorVars["--color-accent"],
      "@media (forced-colors: active)": "currentColor",
    },
  },
});

const FACE_SM = 20;
const FACE_MD = 24;
const FACE_LG = 28;

const sizeStyles = stylex.create({
  sm: {
    minWidth: sizeVars["--size-element-sm"],
    height: sizeVars["--size-element-sm"],
    padding: `calc((${sizeVars["--size-element-sm"]} - ${String(FACE_SM)}px) / 2 - ${borderVars["--border-width"]})`,
    borderStartStartRadius: `calc(${sizeVars["--size-element-sm"]} / 2)`,
    borderStartEndRadius: `calc(${sizeVars["--size-element-sm"]} / 2)`,
    borderEndEndRadius: `calc(${sizeVars["--size-element-sm"]} / 2)`,
  },
  md: {
    minWidth: sizeVars["--size-element-md"],
    height: sizeVars["--size-element-md"],
    padding: `calc((${sizeVars["--size-element-md"]} - ${String(FACE_MD)}px) / 2 - ${borderVars["--border-width"]})`,
    borderStartStartRadius: `calc(${sizeVars["--size-element-md"]} / 2)`,
    borderStartEndRadius: `calc(${sizeVars["--size-element-md"]} / 2)`,
    borderEndEndRadius: `calc(${sizeVars["--size-element-md"]} / 2)`,
  },
  lg: {
    minWidth: sizeVars["--size-element-lg"],
    height: sizeVars["--size-element-lg"],
    padding: `calc((${sizeVars["--size-element-lg"]} - ${String(FACE_LG)}px) / 2 - ${borderVars["--border-width"]})`,
    borderStartStartRadius: `calc(${sizeVars["--size-element-lg"]} / 2)`,
    borderStartEndRadius: `calc(${sizeVars["--size-element-lg"]} / 2)`,
    borderEndEndRadius: `calc(${sizeVars["--size-element-lg"]} / 2)`,
  },
});

const faceSize = { sm: FACE_SM, md: FACE_MD, lg: FACE_LG } as const;

export interface CommentUser {
  readonly id: string;
  readonly name: string;
  readonly kind?: "person" | "agent" | undefined;
  readonly href?: string | undefined;
  readonly src?: string | undefined;
}

export interface CommentPinLookProps {
  readonly label: string;
  readonly participants: readonly [CommentUser, ...CommentUser[]];
  readonly size?: "sm" | "md" | "lg" | undefined;
  readonly threadCount?: number | undefined;
  readonly unreadCount?: number | undefined;
  readonly isHighlighted?: boolean | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface CommentPinProps<M> extends CommentPinLookProps {
  /** Give each pin under the same parent a stable key. */
  readonly key?: string | undefined;
  readonly onPress?: M | undefined;
  readonly element?: ElementOf<M, "button"> | undefined;
}

export const CommentPinOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit Button sends onPress." },
} satisfies OmittedProps;

export const CommentPin = <M>(h: Html.H<M>, props: CommentPinProps<M>) => {
  const {
    label,
    participants,
    size = "sm",
    isHighlighted = false,
    isDisabled = false,
  } = props;
  const requestedThreads = props.threadCount ?? 1;
  const threadCount =
    Number.isInteger(requestedThreads) && requestedThreads > 0
      ? requestedThreads
      : 1;
  const unreadCount = props.unreadCount ?? 0;
  const hasUnread = Number.isInteger(unreadCount) && unreadCount > 0;
  const isGrouped = threadCount > 1;
  const distinct = new Map<string, CommentUser>();
  for (const participant of participants) {
    if (!distinct.has(participant.id))
      distinct.set(participant.id, participant);
  }
  const anonymous: CommentUser = { id: "__anonymous__", name: "" };
  const members = distinct.size === 0 ? [anonymous] : [...distinct.values()];
  const first = participants[0] ?? anonymous;
  const hasOverflow = members.length > 3;
  const avatarSize = faceSize[size];
  const faces = isGrouped
    ? AvatarGroup(h, { size: avatarSize }, (avatarGroup) => [
        ...members.slice(0, hasOverflow ? 2 : 3).map(({ id, name, src }) =>
          Avatar(h, {
            key: id,
            name,
            props: { src },
            tooltip: false,
            avatarGroup,
          }),
        ),
        hasOverflow &&
          AvatarGroupOverflow(h, {
            avatarGroup,
            count: members.length - 2,
            xstyle: styles.overflowCircle,
            children: Icon(h, {
              icon: "moreHorizontal",
              size: size === "lg" ? "sm" : "xsm",
            }),
          }),
      ])
    : Avatar(h, {
        name: first.name,
        props: { src: first.src },
        size: avatarSize,
        tooltip: false,
      });

  const marker = (element: ElementOf<M, "button">) =>
    withStyleX(
      withThemeProps(
        KitButton.Button(h, {
          element,
          props: {
            disabled: isDisabled,
            focusableWhenDisabled: isDisabled,
            type: "button",
          },
          onPress: props.onPress,
        }),
        "comment-pin",
        {
          size,
          grouped: isGrouped ? "grouped" : undefined,
          unread: hasUnread ? "unread" : undefined,
          highlighted: isHighlighted ? "highlighted" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ),
      [
        focusOutlineStyles.focusVisible,
        styles.root,
        sizeStyles[size],
        interactionOverlayStyles.backgroundImage,
        (isGrouped || hasUnread) && styles.withCount,
        isHighlighted && styles.highlighted,
        isDisabled && styles.disabled,
        isDisabled && !isHighlighted && styles.disabledUnhighlighted,
        props.xstyle,
      ],
    )
      .attr("aria-label", label)
      .onMount(PressFeedback())
      .children(
        withStyleX(elementOf(h, "span"), [
          styles.avatarRail,
          isGrouped && styles.groupedRail,
        ])
          .attr("aria-hidden", "true")
          .children(faces),
        (hasUnread || isGrouped) &&
          withStyleX(elementOf(h, "span"), styles.trailing)
            .attr("aria-hidden", "true")
            .children(
              isGrouped &&
                withStyleX(elementOf(h, "span"), styles.count).children(
                  String(threadCount),
                ),
              hasUnread &&
                StatusDot(h, {
                  variant: "accent",
                  label: "",
                  xstyle: styles.unreadDot,
                }),
            ),
      );

  const element = props.element ?? elementOf(h, "button");
  return Tooltip(h, {
    key: props.key === undefined ? undefined : `comment-pin:${props.key}`,
    content: label,
    props: { side: "top", disabled: isDisabled || label.trim() === "" },
    view: ({ trigger }) => marker(trigger(element)),
  });
};
