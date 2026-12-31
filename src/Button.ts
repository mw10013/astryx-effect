// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Button`, ported from Astryx 0.7.35 `Button/Button.tsx` and built
 * on the kit's `Button`. The styles are copied from Astryx's file, which keeps
 * them private; the focus ring, the hover overlay and the icon box are
 * Astryx's exported ones. The ghost variant's pressed fill is copied from
 * `ToggleButton/ToggleButton.tsx`, Astryx's ghost Button that stays pressed.
 *
 * The behavior props, `props` and `onPress`, are the kit's, as
 * `effect/ui/kit/Button` documents them. The look props keep Astryx's names.
 *
 * Without `element`, `isLoading` is the kit's pending state: disabled and
 * focusable. A button the caller disables stays as the caller set it, as
 * Astryx's `isDisabled` wins over its `isLoading`. The caller's `update`
 * still ignores the message a form submit can send while it is busy, as the
 * kit asks.
 *
 * A button that dresses a kit part, passed as `element`, stays off the kit's
 * `Button`, which would overwrite the part's own disabled state: the part
 * owns its press and its disabled state, and the caller chains a click the
 * part does not send. It dims when the part disables it with `:disabled` or
 * `aria-disabled="true"`. The ghost pressed fill follows
 * `aria-pressed="true"` (a `Toggle` or `ToggleGroup` item) and the kit's
 * `data-active` (a `Tabs` tab), not the kit's `data-pressed`, which a
 * popup's trigger also carries while its popup is open.
 *
 * With `href`, it is Astryx's link mode: an `<a>` with the same look and no
 * underline, which the router follows as any anchor, and no kit behavior.
 * Astryx draws a disabled link as a `<button>`; here a caller that needs a
 * disabled one leaves out `href` and disables the button.
 *
 * Left out: a busy link, which Astryx keeps as an `<a>` whose activation it
 * blocks; the custom link component `as`; tracking a held press across
 * controls. Clipped labels opt into a tooltip.
 *
 * Astryx's `tooltip` string draws a tooltip from the button itself. Here a
 * `Tooltip` around the button draws it, and `tooltip` takes the kit's
 * `trigger` part, which the button applies to its `<button>`, its `element`
 * included.
 */

import type { ButtonSize, ButtonVariant } from "@astryxdesign/core/Button";
import { iconBoxSizeStyles } from "@astryxdesign/core/Icon/IconSize.stylex";
import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import { EDGE_COMP_ATTR } from "@astryxdesign/core/Layout/edgeCompensation.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  type ButtonGroupMember,
  buttonGroupMemberStyles,
} from "./buttonGroupMember.ts";
import {
  INPUT_GROUP_ITEM,
  type InputGroupMember,
  inputGroupMemberStyles,
} from "./inputGroupMember.ts";
import {
  cssSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { loadingMessage, SpeakLoading } from "./loadingAnnouncement.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import type { TooltipTrigger } from "./Tooltip.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";

export type { ButtonSize, ButtonVariant } from "@astryxdesign/core/Button";

/**
 * The button's own popup is open. A press does not scale it then, so the
 * popup anchors to the button at rest.
 */
const POPUP_OPEN =
  '[aria-expanded="true"][aria-haspopup]:not([aria-haspopup="false"])';

/** A kit part's on state: a pressed `Toggle` or a selected `Tabs` tab. */
const PRESSED = ':is([aria-pressed="true"],[data-active])';

const TOUCH_PRESS = '[data-astryx-press="on"]';
const DISABLED = ':is(:disabled,[aria-disabled="true"])';

const TouchPress = Mount.make(
  "AstryxButton.TouchPress",
  {},
  (content: HTMLElement) =>
    Effect.callback<never>(() => {
      const button = content.parentElement;
      if (!button) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      let start: PointerEvent | undefined;
      let pressed = button;
      const clear = () => {
        start = undefined;
        delete pressed.dataset.astryxPress;
        if (pressed !== button)
          requestAnimationFrame(() =>
            content.style.removeProperty("--button-touch-events"),
          );
        pressed = button;
      };
      button.addEventListener(
        "pointerdown",
        (event) => {
          if (
            event.pointerType !== "touch" ||
            !event.isPrimary ||
            button.matches(DISABLED) ||
            !matchMedia("(pointer: coarse)").matches
          )
            return;
          const { clientX: x, clientY: y } = event;
          const containsPoint = (element: Element) => {
            const rect = element.getBoundingClientRect();
            return (
              x >= rect.left &&
              x < rect.right &&
              y >= rect.top &&
              y < rect.bottom
            );
          };
          if (!containsPoint(button)) {
            const neighbor = button.ownerDocument
              .elementsFromPoint(x, y)
              .find(
                (element) =>
                  element.matches("button, a[href]") && containsPoint(element),
              );
            if (neighbor instanceof HTMLElement) {
              content.style.setProperty("--button-touch-events", "none");
              pressed = neighbor;
            }
          }
          start = event;
          pressed.dataset.astryxPress = "on";
        },
        { signal },
      );
      button.addEventListener(
        "pointermove",
        (event) => {
          if (
            start?.pointerId === event.pointerId &&
            Math.hypot(
              event.clientX - start.clientX,
              event.clientY - start.clientY,
            ) > 10
          )
            clear();
        },
        { signal },
      );
      const end = (event: PointerEvent) => {
        if (start?.pointerId === event.pointerId) clear();
      };
      button.addEventListener("pointerup", end, { signal });
      button.addEventListener("pointercancel", end, { signal });
      button.addEventListener("lostpointercapture", end, { signal });
      return Effect.sync(() => {
        listeners.abort();
        clear();
      });
    }),
);

const FORCED_COLORS = "@media (forced-colors: active)";

// Copied from Astryx 0.7.35 `Button/Button.tsx`.
const styles = stylex.create({
  noHoldSelection: {
    userSelect: {
      default: null,
      "@media (pointer: coarse) and (not (any-pointer: fine))": "none",
    },
    WebkitUserSelect: {
      default: null,
      "@media (pointer: coarse) and (not (any-pointer: fine))": "none",
    },
  },
  base: {
    "--button-focus-offset": focusVars["--focus-outline-offset"],
    outlineOffset: {
      default: "0",
      ":focus-visible": "var(--button-focus-offset)",
    },
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: `var(--_button-radius, ${radiusVars["--radius-element"]})`,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    whiteSpace: "nowrap",
    minWidth: 0,
    maxWidth: "100%",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: {
      default: "background-image, background-color, color, opacity, transform",
      [POPUP_OPEN]: "background-image, background-color, color, opacity",
    },
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  touch: {
    "--button-touch-opacity": {
      default: "0",
      [`${TOUCH_PRESS}:not(${DISABLED})`]: "1",
    },
    "--button-touch-events": { default: "auto", [DISABLED]: "none" },
    isolation: { default: null, "@media (pointer: coarse)": "isolate" },
    "::before": {
      content: { default: null, "@media (pointer: coarse)": '""' },
      position: "absolute",
      inset: 0,
      borderRadius: "inherit",
      pointerEvents: "none",
      zIndex: -1,
      backgroundColor: colorVars["--color-overlay-pressed"],
      opacity: "var(--button-touch-opacity)",
      transitionProperty: "opacity",
      transitionDuration: {
        default: durationVars["--duration-exit"],
        [TOUCH_PRESS]: "0s",
        "@media (prefers-reduced-motion: reduce)": "0s",
      },
    },
  },
  band: {
    "::after": { pointerEvents: "var(--button-touch-events)" },
  },
  pressable: {
    "--_astryx-press-scale": "initial",
    transform: {
      default: "scale(1)",
      [`${TOUCH_PRESS}:where(:not(:disabled,[aria-disabled="true"],${POPUP_OPEN}))`]:
        {
          default: reducedMotionTransform.pressScale,
          "@media (prefers-reduced-motion: reduce)": "scale(1)",
        },
      [`:active:where(:not(:disabled,[aria-disabled="true"],${POPUP_OPEN}))`]: {
        default: reducedMotionTransform.pressScale,
        "@media (pointer: coarse)": "scale(1)",
        "@media (prefers-reduced-motion: reduce)": "scale(1)",
      },
    },
  },
  disabled: {
    opacity: {
      default: null,
      ':is(:disabled,[aria-disabled="true"]:not([aria-busy="true"]))': 0.5,
    },
  },
  iconOnly: {
    "--button-icon-only-aspect": "1 / 1",
    aspectRatio: "var(--button-icon-only-aspect)",
    paddingInline: 0,
    paddingBlock: 0,
    flexShrink: 0,
    maxWidth: "none",
  },
  endContentWrapper: {
    display: "inline-flex",
    alignItems: "center",
    color: "inherit",
  },
  iconWrapper: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    pointerEvents: "none",
  },
  contentWrapper: {
    display: "flex",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    alignSelf: "stretch",
    flexDirection: "inherit",
    flexWrap: "inherit",
    alignItems: "inherit",
    justifyContent: "inherit",
    gap: "inherit",
    minWidth: 0,
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
  },
  link: {
    textDecoration: "none",
  },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx`: the overlay and hidden
// content of an `isLoading` button.
const loadingStyles = stylex.create({
  hiddenContent: {
    color: "transparent",
  },
  spinnerOverlay: {
    position: "absolute",
    top: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    bottom: 0,
    display: "grid",
    placeItems: "center",
  },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx`.
const sizeStyles = stylex.create({
  sm: { height: `max(${sizeVars["--size-element-sm"]}, 1lh)` },
  md: { height: `max(${sizeVars["--size-element-md"]}, 1lh)` },
  lg: { height: `max(${sizeVars["--size-element-lg"]}, 1lh)` },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx`.
const iconOnlySizeStyles = stylex.create({
  sm: { height: sizeVars["--size-element-sm"] },
  md: { height: sizeVars["--size-element-md"] },
  lg: { height: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx`.
const elevationStyles = stylex.create({
  none: { boxShadow: "none" },
  low: { boxShadow: shadowVars["--shadow-low"] },
  med: { boxShadow: shadowVars["--shadow-med"] },
  high: { boxShadow: shadowVars["--shadow-high"] },
});

export type ButtonElevation = keyof typeof elevationStyles;

// Copied from Astryx 0.7.35 `Button/Button.tsx`; the ghost variant's pressed
// arms from `ToggleButton/ToggleButton.tsx`.
const variants = stylex.create({
  primary: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    "--_button-fill": colorVars["--color-accent"],
    "--_button-on-fill": colorVars["--color-on-accent"],
  },
  secondary: {
    backgroundColor: colorVars["--color-neutral"],
    color: colorVars["--color-text-primary"],
  },
  ghost: {
    forcedColorAdjust: { default: null, [PRESSED]: "none" },
    backgroundColor: {
      default: "transparent",
      [PRESSED]: {
        default: colorVars["--color-overlay-pressed"],
        [FORCED_COLORS]: "Highlight",
      },
    },
    color: {
      default: colorVars["--color-text-primary"],
      [PRESSED]: {
        default: colorVars["--color-text-primary"],
        [FORCED_COLORS]: "HighlightText",
      },
    },
  },
  destructive: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
    "--_button-fill": colorVars["--color-error"],
    "--_button-on-fill": colorVars["--color-on-error"],
    borderColor: {
      default: null,
      [FORCED_COLORS]: "CanvasText",
    },
    outlineColor: {
      default: null,
      ":focus-visible": colorVars["--color-error"],
    },
  },
});

// Copied from Astryx 0.7.35 `Button/Button.tsx`: a solid variant's edge in
// forced colors, which discard its fill.
const forcedColorsEdge = stylex.create({
  standalone: {
    borderWidth: { default: 0, [FORCED_COLORS]: "1px" },
    borderStyle: { default: "none", [FORCED_COLORS]: "solid" },
    borderColor: { default: null, [FORCED_COLORS]: "ButtonText" },
  },
});

const iconSizeByButtonSize = {
  sm: "sm",
  md: "sm",
  lg: "md",
} as const satisfies Record<ButtonSize, keyof typeof iconBoxSizeStyles>;

/** The props that draw the button, with Astryx's names and values. */
export interface ButtonLookProps<M> {
  /** The visible text, or the `aria-label` when `isIconOnly`. */
  readonly label: string;
  /** Show a clipped label in full on hover or keyboard focus. Repeated labels need distinct keys. */
  readonly hasTruncateTooltip?: boolean | undefined;
  readonly key?: string | undefined;
  readonly children?: View.Content<M> | string | undefined;
  /** `secondary` by default. */
  readonly variant?: ButtonVariant | undefined;
  /** `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: ButtonElevation | undefined;
  readonly name?: string | undefined;
  readonly value?: string | number | readonly string[] | undefined;
  /** The `id` of the form the button submits. */
  readonly form?: string | undefined;
  /**
   * Busy: a spinner over the hidden content, and `aria-busy`. Without
   * `element`, the kit's pending state too: disabled and focusable.
   */
  readonly isLoading?: boolean | undefined;
  /** Drawn before the label, in a box of the button's icon size. */
  readonly icon?: View.Content<M> | string | undefined;
  /** A square button that draws only `icon`, named by `label`. */
  readonly isIconOnly?: boolean | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** Drawn after the label; left out when `isIconOnly`. */
  readonly endContent?: View.Content<M> | string | undefined;
  /** StyleX styles merged after the button's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/**
 * The kit's `props` and `onPress`, or `element`: the `<button>` a kit part
 * made from the caller's `h.button`, such as `Menu`'s `trigger` or
 * `Toolbar`'s `button`, which owns its press and disabled state.
 */
export type ButtonBehaviorProps<M> = (
  | (Pick<KitButtonOptions<M>, "props" | "onPress"> & {
      readonly element?: undefined;
    })
  | {
      readonly element: ElementOf<M, "button">;
      readonly props?: undefined;
      readonly onPress?: undefined;
    }
) & {
  /** The `trigger` part of the `Tooltip` that describes the button. */
  readonly tooltip?: TooltipTrigger | undefined;
  /**
   * The `InputGroup` the button sits in as an addon, which its members
   * callback hands over: the button takes the group's size and disabled
   * state, and joins its neighbours' corners.
   */
  readonly inputGroup?: InputGroupMember | undefined;
  /**
   * The button's place in the `ButtonGroup` it sits in, which the group's
   * members callback hands over: the button takes the group's size and joins
   * its neighbours. The group's item for it disables it, not its own
   * `props`; disable the item of a busy button too. A popup on the button
   * takes `buttonGroup.isDisabled` as its own `props.disabled`.
   */
  readonly buttonGroup?: ButtonGroupMember | undefined;
};

export type ButtonProps<M> = ButtonLookProps<M> &
  ButtonBehaviorProps<M> & { readonly href?: undefined };

/**
 * Link mode, Astryx's `href`: an `<a>` with the button's look, which the
 * router follows as it does any anchor. It has no kit behavior, so it takes
 * no `props`, `onPress`, `element` or busy state, and no form attributes.
 */
export type ButtonLinkProps<M> = Omit<
  ButtonLookProps<M>,
  "isLoading" | "name" | "value" | "form"
> & {
  readonly href: string;
  readonly buttonGroup?: ButtonGroupMember | undefined;
  /** The anchor's `target`, such as `_blank`. */
  readonly target?: string | undefined;
  /** The anchor's `rel`, such as `noopener noreferrer`. */
  readonly rel?: string | undefined;
  /** The `trigger` part of the `Tooltip` that describes the link. */
  readonly tooltip?: TooltipTrigger | undefined;
  readonly element?: undefined;
  readonly props?: undefined;
  readonly onPress?: undefined;
};

/** Every Astryx prop `Button` takes, in either mode, for `props.test.ts`. */
export type ButtonAllLookProps<M> = ButtonLookProps<M> &
  Pick<ButtonLinkProps<M>, "target" | "rel"> & {
    readonly href?: string | undefined;
  };

/**
 * Draws the button's look on `base`, a `<button>` or a link mode `<a>`: its
 * classes, theme attributes, label, icon and end content.
 */
const dress = <M, T extends "a" | "button">(
  h: Html.H<M>,
  base: ElementOf<M, T>,
  props: Omit<ButtonLookProps<M>, "name" | "value" | "form"> &
    Pick<ButtonBehaviorProps<M>, "buttonGroup">,
  content: View.Content<M> | string | undefined,
  isLink = false,
  isGroupAddon = false,
): ElementOf<M, T> => {
  const variant = props.variant ?? "secondary";
  const buttonSize = props.size ?? "md";
  const { buttonGroup } = props;
  // The group's shadow lifts its buttons as one surface.
  const elevation = buttonGroup ? "none" : (props.elevation ?? "none");
  const isIconOnly = props.isIconOnly === true;
  const isSolid = variant !== "ghost";
  const isLoading = props.isLoading === true;
  const iconSize = iconSizeByButtonSize[buttonSize];
  return withStyleX(
    withThemeProps(base, "button", {
      variant,
      size: buttonSize,
      elevation,
    }),
    [
      focusOutlineStyles.focusVisible,
      styles.base,
      isIconOnly ? iconOnlySizeStyles[buttonSize] : sizeStyles[buttonSize],
      isIconOnly && styles.iconOnly,
      interactionOverlayStyles.backgroundImage,
      !isLink && styles.noHoldSelection,
      styles.disabled,
      styles.touch,
      touchHitAreaStyles.room,
      buttonGroup &&
        (buttonGroup.orientation === "vertical"
          ? touchHitAreaStyles.blockGroup0
          : touchHitAreaStyles.inlineGroup0),
      (buttonGroup !== undefined ||
        base.elementAttrs["data-grouped"] === "grouped") &&
        touchHitAreaStyles.member,
      isGroupAddon && touchHitAreaStyles.inline,
      buttonGroup
        ? buttonGroupMemberStyles(buttonGroup, variant)
        : [
            styles.pressable,
            elevationStyles[elevation],
            isSolid && forcedColorsEdge.standalone,
          ],
      isGroupAddon && inputGroupMemberStyles.buttonAddon,
      variants[variant],
      isLink && styles.link,
      props.xstyle,
    ],
    { width: cssSize(props.width) },
  )
    .attr(
      "aria-label",
      (isIconOnly && props.label !== "") ||
        (isLoading && !isIconOnly) ||
        content !== undefined
        ? props.label
        : undefined,
    )
    .attr("aria-busy", isLoading ? "true" : undefined)
    .attr(INPUT_GROUP_ITEM, isGroupAddon ? "" : undefined)
    .attr(EDGE_COMP_ATTR, variant === "ghost" ? "" : undefined)
    .forward((node) =>
      node.attr("data-is-pressed", node.elementAttrs["aria-pressed"]),
    )
    .children(
      isLoading &&
        withStyleX(elementOf(h, "span"), loadingStyles.spinnerOverlay)
          .attr("aria-hidden", "true")
          .onMount(SpeakLoading({ message: loadingMessage(h), overlay: true }))
          .children(Spinner(h, { size: "sm", shade: "inherit" })),
      withStyleX(elementOf(h, "span"), [
        styles.contentWrapper,
        touchHitAreaStyles.band,
        styles.band,
        isLoading && loadingStyles.hiddenContent,
      ])
        .onMount(TouchPress())
        .attr("aria-hidden", isLoading ? "true" : undefined)
        .children(
          props.icon !== undefined &&
            withStyleX(elementOf(h, "span"), [
              styles.iconWrapper,
              iconBoxSizeStyles[iconSize],
            ]).children(props.icon),
          !isIconOnly &&
            withStyleX(elementOf(h, "span"), styles.labelText)
              .attr(
                "id",
                props.hasTruncateTooltip
                  ? h.id("button-label", props.key ?? props.label)
                  : undefined,
              )
              .children(
                content ?? props.label,
                props.hasTruncateTooltip &&
                  TruncateTooltip(h, {
                    key: `button:${props.key ?? props.label}`,
                    props: { side: "top", hoverOnly: true },
                  }),
              ),
          !isIconOnly &&
            props.endContent !== undefined &&
            withStyleX(elementOf(h, "span"), styles.endContentWrapper).children(
              props.endContent,
            ),
        ),
    );
};

/**
 * A button with Astryx's look and the kit's behavior. Returns the
 * `<button>`'s builder with its label and icon drawn, so the caller chains
 * attributes, not children, and a click only beside `element`. A kit part
 * that dresses a button, such as `Menu`'s `trigger`, `Dialog`'s `close` or
 * `Toolbar`'s `button`, comes in as `element`. With `href`, it is a link
 * styled as a button, and returns the `<a>`'s builder.
 */
export function Button<M>(
  h: Html.H<M>,
  props: ButtonLinkProps<M>,
): ElementOf<M, "a">;
export function Button<M>(
  h: Html.H<M>,
  props: ButtonProps<M>,
): ElementOf<M, "button">;
export function Button<M>(
  h: Html.H<M>,
  props: ButtonProps<M> | ButtonLinkProps<M>,
): ElementOf<M, "a"> | ElementOf<M, "button">;
export function Button<M>(
  h: Html.H<M>,
  props: ButtonProps<M> | ButtonLinkProps<M>,
) {
  if (!("href" in props) || props.href === undefined)
    return buttonWithContent(h, props, props.children);
  const link = elementOf(h, "a");
  const base = props.buttonGroup?.link(link) ?? link;
  return dress(
    h,
    props.tooltip?.(base) ?? base,
    { ...props, size: props.size ?? props.buttonGroup?.size },
    props.children,
    true,
  )
    .attr("href", props.buttonGroup?.isDisabled ? undefined : props.href)
    .attr("role", props.buttonGroup?.isDisabled ? "link" : undefined)
    .attr("aria-disabled", props.buttonGroup?.isDisabled ? "true" : undefined)
    .attr("target", props.target)
    .attr("rel", props.rel);
}

/**
 * `Button` with `content` drawn in the label's place, as Astryx's `children`;
 * `label` then names the button. `ToggleButton` draws its label this way.
 */
export const buttonWithContent = <M>(
  h: Html.H<M>,
  props: ButtonProps<M>,
  content: View.Content<M> | string | undefined,
): ElementOf<M, "button"> => {
  const isLoading = props.isLoading === true;
  const group = props.inputGroup;
  const { buttonGroup } = props;
  const element = props.element ?? elementOf(h, "button");
  const base = buttonGroup?.part(element) ?? element;
  const button = dress(
    h,
    props.tooltip?.(base) ?? base,
    { ...props, size: props.size ?? buttonGroup?.size ?? group?.size },
    content,
    false,
    group !== undefined,
  )
    .attr("name", props.name)
    .attr("value", props.value === undefined ? undefined : String(props.value))
    .attr("form", props.form);
  if (props.element !== undefined) return button;
  const kitProps =
    group?.isDisabled === true
      ? { ...props.props, disabled: true }
      : props.props;
  return KitButton.Button(h, {
    element: button,
    props:
      isLoading && kitProps?.disabled !== true
        ? { ...kitProps, disabled: true, focusableWhenDisabled: true }
        : kitProps,
    onPress: props.onPress,
  });
};

/** For `forward`: `Button` writes its own `aria-busy`, so this goes on after it. */
export const afterButtonLook =
  (attrs: Readonly<Record<string, string | undefined>>) =>
  <M>(node: ElementOf<M, "button">) =>
    node.attrs(attrs);

/** The Astryx props `Button` and `IconButton` both leave out. */
export const buttonActionOmissions = {
  clickAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the loading state; `onPress` sends a message and `isLoading` shows busy.",
  },
  isInterruptible: {
    rule: "react-runtime",
    reason: "Belongs to `clickAction`.",
  },
  as: {
    rule: "react-runtime",
    reason:
      "A custom link component, such as a router's; the router follows a plain `<a>`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `props.disabled`, with `focusableWhenDisabled`.",
  },
  onClick: { rule: "kit-owns-it", reason: "The kit's `onPress`." },
  type: { rule: "kit-owns-it", reason: "The kit's `props.type`." },
  tooltip: {
    rule: "kit-owns-it",
    reason:
      "A `Tooltip` around the button draws it; `tooltip` takes the tooltip's `trigger` part.",
  },
} satisfies OmittedProps;

export const ButtonOmittedProps = {
  ...buttonActionOmissions,

  ref: sharedOmissions.ref,
} satisfies OmittedProps;
