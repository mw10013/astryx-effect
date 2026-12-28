// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatLayoutScrollButton`, ported from Astryx 0.7.35
 * `Chat/ChatLayoutScrollButton.tsx`: the pill above the composer that goes back
 * to the end of the conversation. The styles are copied, since Astryx keeps
 * them private. `ChatLayout` draws one by default.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { Button, type ButtonBehaviorProps } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex.ts";

// Copied from Astryx 0.7.35 `Chat/ChatLayoutScrollButton.tsx`.
const styles = stylex.create({
  wrapper: {
    display: "flex",
    justifyContent: "center",
    paddingBlockEnd: spacingVars["--spacing-3"],
  },
  container: {
    pointerEvents: "auto",
    contain: "layout style",
    overflow: "hidden",
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-background-popover"],
    boxShadow: shadowVars["--shadow-med"],
    height: sizeVars["--size-element-md"],
    transitionProperty: "opacity, transform, max-width, visibility",
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast-max"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
  },
  hidden: {
    opacity: 0,
    pointerEvents: "none",
    visibility: "hidden",
    maxWidth: sizeVars["--size-element-md"],
  },
  visible: {
    opacity: 1,
    pointerEvents: "auto",
    visibility: "visible",
  },
  collapsed: {
    maxWidth: sizeVars["--size-element-md"],
  },
  expanded: {
    maxWidth: "200px",
  },
  button: {
    [radiusVars["--radius-element"] as string]: radiusVars["--radius-full"],
    whiteSpace: "nowrap",
    paddingInline: spacingVars["--spacing-2"],
  },
  buttonWithLabel: {
    paddingInlineEnd: spacingVars["--spacing-3"],
  },
});

/** Takes `onPress`, or `element` with `ChatStreamScroll`'s `toEnd` part on it. */
export type ChatLayoutScrollButtonProps<M> = Pick<
  ButtonBehaviorProps<M>,
  "element" | "onPress"
> & {
  readonly isVisible: boolean;
  /** Widens the pill to show it, such as "New messages". */
  readonly label?: string | undefined;
  /** StyleX styles merged after the outer box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
};

export const ChatLayoutScrollButtonOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit's `onPress`." },
} satisfies OmittedProps;

/** Returns the box that centers the pill; chain no children on it. */
export const ChatLayoutScrollButton = <M>(
  h: Html.H<M>,
  props: ChatLayoutScrollButtonProps<M>,
): ElementOf<M, "div"> => {
  const { isVisible, label = "" } = props;
  const isWide = label !== "";
  const look = {
    label: isWide ? label : "Scroll to bottom",
    icon: Icon(h, { icon: "chevronDown", size: "md" }),
    variant: "ghost",
    size: "md",
    isIconOnly: !isWide,
    xstyle: [styles.button, isWide && styles.buttonWithLabel],
  } as const;
  return withStyleX(elementOf(h, "div"), [
    styles.wrapper,
    props.xstyle,
  ]).children(
    withStyleX(
      withThemeProps(elementOf(h, "div"), "chat-layout-scroll-button", {}),
      [
        styles.container,
        isVisible ? styles.visible : styles.hidden,
        isWide ? styles.expanded : styles.collapsed,
      ],
    )
      .attr("inert", isVisible ? undefined : "")
      .children(
        props.element === undefined
          ? Button(h, { ...look, onPress: props.onPress })
          : Button(h, {
              ...look,
              element: props.element.attr("type", "button"),
            }),
      ),
  );
};
