// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Token`, its look ported from Astryx 0.7.23 `Token/Token.tsx` and
 * its two actions drawn on the kit's `Button`: the token's own press, and
 * the remove button. The styles are copied, since Astryx keeps them private,
 * and so is the focus-owner ring of `privateAttributes/focusOwner.stylex.ts`,
 * which rings the token when its inner button has keyboard focus.
 *
 * With `onPress`, the token is a `<span>` holding an invisible `<button>`
 * around the label, as Astryx's is with `onClick`. Astryx's container passes
 * a click anywhere on the token to that button; Effect UI's click payload
 * has no target to tell a click on Remove apart, so here the button's
 * `::after` stretches over the token instead, under the remove button and
 * the end content.
 *
 * A disabled token's buttons stay focusable, with `aria-disabled`, as
 * Astryx's do.
 *
 * Left out: the link token (`href`); the touch press feedback; the focus
 * handoff between a link token's structures; the Tokenizer's naming context.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { TokenColor, TokenSize } from "@astryxdesign/core/Token";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";

export type { TokenColor, TokenSize } from "@astryxdesign/core/Token";

// Copied from Astryx 0.7.23 `Token/Token.tsx`. `actionHost`, `stretched`
// and `aboveAction` are the port's: the inner button's `::after` covers the
// token, and the end content sits above it.
const styles = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    paddingBlock: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-inner"],
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    whiteSpace: "nowrap",
    textDecoration: "none",
    maxWidth: "100%",
    overflow: "hidden",
  },
  label: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    minWidth: 0,
    unicodeBidi: "isolate",
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-image",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
    pointerEvents: "none",
  },
  labelHidden: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  },
  invisibleButton: {
    cursor: {
      default: "inherit",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: "inherit",
    outline: "none",
    overflow: "hidden",
    minWidth: 0,
  },
  endContent: {
    display: {
      default: "inline-flex",
      ":empty": "none",
    },
    alignItems: "center",
    minWidth: 0,
    overflow: "hidden",
    padding: `calc(${focusVars["--focus-outline-width"]} + ${focusVars["--focus-outline-offset"]})`,
    margin: `calc(-1 * (${focusVars["--focus-outline-width"]} + ${focusVars["--focus-outline-offset"]}))`,
  },
  removeButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    padding: 0,
    marginInlineEnd: `calc(-1 * ${spacingVars["--spacing-1"]})`,
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-full"],
    width: "16px",
    height: "16px",
    flexShrink: 0,
    color: "inherit",
    "::after": {
      content: '""',
      position: "absolute",
      inset: "-4px",
    },
  },
  actionHost: {
    position: "relative",
  },
  stretched: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
  aboveAction: {
    position: "relative",
  },
});

// Copied from Astryx 0.7.23 `privateAttributes/focusOwner.stylex.ts`.
const FOCUS_OWNER = "data-astryx-focus-owner";
const OWNER_FOCUSED =
  ':has(> [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible)';
const focusOwnerStyles = stylex.create({
  focusWithinOwner: {
    outlineWidth: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [OWNER_FOCUSED]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [OWNER_FOCUSED]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-offset"],
    },
  },
});

// The remove glyph's box at Astryx's `xsm`, from `Icon/IconSize.stylex.ts`.
const removeIconStyles = stylex.create({
  xsm: {
    width: "var(--_icon-width, 0.75rem)",
    height: "var(--_icon-height, 0.75rem)",
    fontSize: "min(var(--_icon-width, 0.75rem), var(--_icon-height, 0.75rem))",
  },
});

// Copied from Astryx 0.7.23 `Token/Token.tsx`.
const sizeStyles = stylex.create({
  sm: {
    height: `calc(${sizeVars["--size-element-sm"]} - 8px)`,
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    paddingInline: spacingVars["--spacing-2"],
  },
  md: {
    height: `calc(${sizeVars["--size-element-md"]} - 8px)`,
    paddingInline: spacingVars["--spacing-2"],
  },
  lg: {
    height: `calc(${sizeVars["--size-element-lg"]} - 8px)`,
    paddingInline: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.23 `Token/Token.tsx`.
const colorStyles = stylex.create({
  default: {
    backgroundColor: colorVars["--color-neutral"],
    color: colorVars["--color-text-primary"],
  },
  red: {
    backgroundColor: colorVars["--color-background-red"],
    color: colorVars["--color-text-red"],
  },
  orange: {
    backgroundColor: colorVars["--color-background-orange"],
    color: colorVars["--color-text-orange"],
  },
  yellow: {
    backgroundColor: colorVars["--color-background-yellow"],
    color: colorVars["--color-text-yellow"],
  },
  green: {
    backgroundColor: colorVars["--color-background-green"],
    color: colorVars["--color-text-green"],
  },
  teal: {
    backgroundColor: colorVars["--color-background-teal"],
    color: colorVars["--color-text-teal"],
  },
  cyan: {
    backgroundColor: colorVars["--color-background-cyan"],
    color: colorVars["--color-text-cyan"],
  },
  blue: {
    backgroundColor: colorVars["--color-background-blue"],
    color: colorVars["--color-text-blue"],
  },
  purple: {
    backgroundColor: colorVars["--color-background-purple"],
    color: colorVars["--color-text-purple"],
  },
  pink: {
    backgroundColor: colorVars["--color-background-pink"],
    color: colorVars["--color-text-pink"],
  },
  gray: {
    backgroundColor: colorVars["--color-background-gray"],
    color: colorVars["--color-text-gray"],
  },
});

/** The props that draw the token, with Astryx's names. */
export interface TokenLookProps<M> {
  /** The text, and the remove button's name. */
  readonly label: string;
  /** `md` by default. */
  readonly size?: TokenSize | undefined;
  /** `default` by default. */
  readonly color?: TokenColor | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Input<M>;
  /** Dims the token; its buttons stay focusable and send nothing. */
  readonly isDisabled?: boolean | undefined;
  /** The token's `aria-description`. */
  readonly description?: string | undefined;
  /** Drawn after the label, before the remove button. */
  readonly endContent?: View.Input<M>;
  /** Hides the label from sight; it still names the token. */
  readonly isLabelHidden?: boolean | undefined;
  /** StyleX styles merged after the token's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/** The kit `Button` messages of the token's two actions. */
export interface TokenBehaviorProps<M> {
  /** Sent when the token is pressed; makes it a button. */
  readonly onPress?: KitButtonOptions<M>["onPress"];
  /** Sent when the remove button is pressed; draws it. */
  readonly onRemove?: KitButtonOptions<M>["onPress"];
  /**
   * The remove button's own builder, such as the kit combobox's `chipRemove`
   * part, which handles its press; draws it in place of `onRemove`'s.
   */
  readonly removeElement?: ElementOf<M, "button"> | undefined;
}

export type TokenProps<M> = TokenLookProps<M> & TokenBehaviorProps<M>;

export const TokenOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
  onRemove: {
    rule: "kit-owns-it",
    reason: "The remove button's kit `Button` message, `onRemove`.",
  },
  href: {
    rule: "out-of-scope",
    reason: "The link token; the caller wraps the token in a link.",
  },
} satisfies OmittedProps;

const hasContent = (content: unknown): boolean =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== "";

/**
 * A compact label with Astryx's look: static, or a button with `onPress`,
 * with a remove button for `onRemove`. Returns the token's `<span>`.
 */
export const Token = <M>(
  h: Html.H<M>,
  props: TokenProps<M>,
): ElementOf<M, "span"> => {
  const size = props.size ?? "md";
  const color = props.color ?? "default";
  const isDisabled = props.isDisabled === true;
  const isLabelHidden = props.isLabelHidden === true;
  const isButton = props.onPress !== undefined;
  const disabledProps = isDisabled
    ? { disabled: true, focusableWhenDisabled: true }
    : undefined;
  const dir = cutTextDirection(props.label);
  const label = withStyleX(elementOf(h, "span"), [
    styles.label,
    dir !== undefined && truncatedTextStyles.pageAlign,
    isLabelHidden && styles.labelHidden,
  ])
    .attr("dir", dir)
    .children(props.label);
  const endSlot =
    hasContent(props.endContent) &&
    withStyleX(elementOf(h, "span"), [
      styles.endContent,
      isButton && styles.aboveAction,
    ]).children(props.endContent);
  const remove = (element: ElementOf<M, "button">) =>
    withStyleX(element, [
      focusOutlineStyles.focusVisible,
      styles.removeButton,
      interactionOverlayStyles.backgroundImage,
    ])
      .attr("aria-label", `Remove ${props.label}`)
      .attr("data-astryx-token-remove", "")
      .children(
        Icon(h, { icon: "close", xstyle: removeIconStyles.xsm, size: "sm" }),
      );
  const removeButton =
    props.removeElement === undefined
      ? props.onRemove !== undefined &&
        KitButton.Button(h, {
          element: remove(elementOf(h, "button")),
          props: disabledProps,
          onPress: props.onRemove,
        })
      : remove(props.removeElement);
  const root = withStyleX(
    withThemeProps(elementOf(h, "span"), "token", {
      color,
      size,
      disabled: isDisabled ? "disabled" : undefined,
    }),
    [
      isButton && focusOwnerStyles.focusWithinOwner,
      styles.base,
      sizeStyles[size],
      colorStyles[color],
      isButton && styles.interactive,
      isButton && interactionOverlayStyles.backgroundImage,
      isButton && styles.actionHost,
      isDisabled && styles.disabled,
      props.xstyle,
    ],
  )
    .attr("aria-label", isLabelHidden ? props.label : undefined)
    .attr("aria-description", props.description);
  if (!isButton) return root.children(props.icon, label, endSlot, removeButton);
  return root.children(
    props.icon,
    KitButton.Button(h, {
      element: withStyleX(elementOf(h, "button"), [
        styles.invisibleButton,
        styles.stretched,
      ])
        .attr(FOCUS_OWNER, "")
        .children(label),
      props: disabledProps,
      onPress: props.onPress,
    }).key("token-press"),
    endSlot,
    removeButton,
  );
};
