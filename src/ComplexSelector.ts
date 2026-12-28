// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ComplexSelector`: a field whose popup holds content of the
 * caller's own, such as a price slider or a grid. It is the kit's `Popover`
 * inside `fieldParts.ts`'s field, with the look of Astryx 0.7.35
 * `ComplexSelector/ComplexSelector.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Popover` documents it. The
 * caller's Model holds the value, any draft of it, and `props.open`, so its
 * `update` can store the value and close the popup in one step.
 *
 * The trigger is the kit's button that opens a dialog, where Astryx's is a
 * `combobox` that ArrowDown opens too. Its name is the label, then the value.
 * A button can't say it is required or read-only, so hidden text describes it.
 *
 * `props.disabled` makes the trigger natively disabled, so it leaves the tab
 * order, and `disabledMessage` is the box's `title` and the trigger's
 * description. `props.readOnly`, which Astryx lacks, draws the field as
 * `Selector` draws a read-only one. The popup still opens, and its content is
 * the caller's to draw without controls.
 *
 * Left out: `statusVariant: 'tooltip'`, which hides the status message behind
 * hover and focus; use `attached` or `detached` (#146). The announcement as
 * `isLoading` starts.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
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
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitPopover from "effect/ui/kit/Popover";
import * as View from "effect/ui/View";

import {
  type FieldLookProps,
  type FieldStatusType,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  POPOVER_ENTRANCE,
  type PopoverBehaviorProps,
  type PopoverLookProps,
  type PopoverParts,
  popoverStyles,
} from "./Popover.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type ComplexSelectorSize = "sm" | "md" | "lg";
export type ComplexSelectorVariant = "input" | "secondary" | "ghost";
export type ComplexSelectorStatusType = FieldStatusType;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";
const KEYBOARD_FOCUS = ":has(:focus-visible)";
const HOVER =
  ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))';

// Copied from Astryx 0.7.35 `ComplexSelector/ComplexSelector.tsx`. `trigger`
// adds the `::after` that carries a press on the box to the button.
const styles = stylex.create({
  box: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-label-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-label-size"]})`,
      },
    },
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    cursor: "pointer",
  },
  // Astryx's `focusOutlineStyles.focusWithinCombobox`, which sits in a layer
  // below `wrapperStyles.base`'s `outline`.
  focusRing: {
    outlineWidth: {
      default: "0",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-offset"],
    },
  },
  trigger: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    color: "inherit",
    cursor: "inherit",
    outline: "none",
    borderRadius: radiusVars["--radius-element"],
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
  value: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textAlign: "start",
  },
  placeholder: {
    color: colorVars["--color-text-secondary"],
  },
  ghost: {
    width: "auto",
    borderWidth: 0,
    backgroundColor: "transparent",
    boxShadow: {
      default: "none",
      [HOVER]: { "@media (hover: hover)": "none" },
      ":focus-within": "none",
    },
    fontWeight: fontWeightVars["--font-weight-medium"],
    transitionProperty: "background-image, background-color, color, opacity",
  },
  secondary: {
    borderWidth: 0,
    backgroundColor: colorVars["--color-neutral"],
    boxShadow: {
      default: "none",
      [HOVER]: { "@media (hover: hover)": "none" },
      ":focus-within": "none",
    },
    fontWeight: fontWeightVars["--font-weight-medium"],
    transitionProperty: "background-image, background-color, color, opacity",
  },
  noOverlay: {
    backgroundImage: "none",
  },
  defaultCursor: {
    cursor: "default",
  },
  icon: {
    flexShrink: 0,
  },
  iconRotation: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transformOrigin: "center",
  },
  iconOpen: {
    transform: "rotate(180deg)",
  },
  content: {
    boxSizing: "border-box",
    maxHeight: "min(480px, var(--available-height))",
    overflow: "auto",
    padding: spacingVars["--spacing-3"],
  },
  // Not Astryx's: the box around `renderTrigger`'s control draws nothing.
  bare: {
    display: "contents",
  },
});

// Copied from Astryx 0.7.35 `ComplexSelector/ComplexSelector.tsx`.
const sizeStyles = stylex.create({
  sm: { height: sizeVars["--size-element-sm"] },
  md: { height: sizeVars["--size-element-md"] },
  lg: { height: sizeVars["--size-element-lg"] },
});

/** The props that draw the selector, with Astryx's names and values. */
export interface ComplexSelectorLookProps<M, R = never> extends FieldLookProps {
  /**
   * What the popup shows, or a function that draws it from the kit's parts.
   * It scrolls past 480 pixels, or past the room the viewport has.
   */
  readonly content: PopoverLookProps<M, R>["content"];
  /** The value as the box shows it; without one, the box shows `placeholder`. */
  readonly triggerLabel?: View.Input<M, R> | undefined;
  /** "Select…" by default. */
  readonly placeholder?: View.Input<M, R> | undefined;
  /** `md` by default. */
  readonly size?: ComplexSelectorSize | undefined;
  /** `input`, the bordered box, by default. */
  readonly variant?: ComplexSelectorVariant | undefined;
  /** Drawn at the start of the box. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** A spinner in the box, and `aria-busy` on the trigger. */
  readonly isLoading?: boolean | undefined;
  /** Why the selector is disabled, shown while `props.disabled`. */
  readonly disabledMessage?: string | undefined;
  /** Help in an `InfoTip` after the label. */
  readonly labelTooltip?: string | undefined;
  /**
   * Draws a control of the caller's own with the kit's `trigger` part, in
   * place of the field and its box. `label` still names the popup, and
   * `props.disabled` still disables the trigger. The other field props draw
   * nothing.
   */
  readonly renderTrigger?:
    | ((popover: PopoverParts) => View.Input<M, R>)
    | undefined;
  /** StyleX styles merged after those of the box around the content. */
  readonly contentXstyle?: stylex.StyleXStyles | undefined;
}

export interface ComplexSelectorOptions<M, R = never>
  extends
    ComplexSelectorLookProps<M, R>,
    Pick<PopoverBehaviorProps<M>, "key" | "onEmit"> {
  /** The kit `Popover`'s props, and the field's state. */
  readonly props: KitPopover.PopoverProps & {
    readonly disabled?: boolean | undefined;
    readonly readOnly?: boolean | undefined;
    readonly invalid?: boolean | undefined;
  };
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const ComplexSelectorOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The caller's Model holds it, and draws `content` from it.",
  },
  onChange: {
    rule: "kit-owns-it",
    reason: "The controls in `content` send the caller's own messages.",
  },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; the caller runs a command and passes `isLoading`.",
  },
  children: { rule: "kit-owns-it", reason: "`content`, as `Popover`'s." },
  isDisabled: { rule: "kit-owns-it", reason: "`Field`'s `props.disabled`." },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  handleRef: {
    rule: "react-runtime",
    reason: "A React ref; the caller's `update` sets `props.open`.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "The kit's trigger handles the press and emits `RequestedOpen`.",
  },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The kit's trigger owns its keyboard.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

type KitParts = Parameters<
  NonNullable<Parameters<typeof KitPopover.Popover>[1]["view"]>
>[0];

const popupLayer = <M, R>(
  h: Html.H<M>,
  popover: KitParts,
  options: ComplexSelectorOptions<M, R>,
) =>
  popover.portal(elementOf(h, "div"))?.children(
    popover
      .positioner(
        withStyleX(elementOf(h, "div"), [
          layerTextReset.reset,
          overlayPaddingReset.reset,
        ]),
      )
      .children(
        withStyleX(
          withThemeProps(
            popover.popup(elementOf(h, "div")),
            "complex-selector-popup",
            {},
          ),
          [
            surfaceEdgeStyles.edgeWithFocusRing,
            popoverStyles.surface,
            popoverStyles.surfaceViewportFit,
            popoverStyles.matchTrigger,
            POPOVER_ENTRANCE[popover.side],
          ],
        )
          .attr("aria-label", options.label)
          .children(
            withStyleX(elementOf(h, "div"), [
              styles.content,
              options.contentXstyle,
            ]).children(
              typeof options.content === "function"
                ? options.content(popover)
                : options.content,
            ),
          ),
      ),
  );

const field = <M, R>(
  h: Html.H<M>,
  popover: KitParts,
  options: ComplexSelectorOptions<M, R>,
  boxId: string,
) => {
  const size = options.size ?? "md";
  const variant = options.variant ?? "input";
  const isInput = variant === "input";
  const idKey = options.key ?? options.label;
  const id = (name: string) => h.id(`complex-selector-${name}`, idKey);
  const { disabledMessage } = options;
  return TextField<M, R>(h, {
    id: "complex-selector",
    // A borderless box keeps its message apart, as Astryx's does.
    look: {
      ...options,
      statusVariant: isInput ? options.statusVariant : "detached",
    },
    props: { disabled: options.props.disabled, invalid: options.props.invalid },
    error: options.error,
    label: h.label.attr("id", id("label")).attr("for", id("trigger")),
    labelTooltip: options.labelTooltip,
    describesRequired: true,
    control: ({ member, status, isAttached, isDisabled, describedBy }) => {
      const isReadOnly = options.props.readOnly === true && !isDisabled;
      const hint = isDisabled
        ? disabledMessage
        : isReadOnly
          ? "Read-only"
          : undefined;
      const box = withStyleX(
        withThemeProps(elementOf(h, "div"), "complex-selector", {
          variant,
          size,
          status,
        }),
        [
          wrapperStyles.base,
          styles.box,
          sizeStyles[size],
          styles.focusRing,
          variant === "secondary" && styles.secondary,
          variant === "ghost" && styles.ghost,
          !isInput && interactionOverlayStyles.backgroundImage,
          isDisabled && wrapperStyles.disabled,
          !isInput && (isDisabled || isReadOnly) && styles.noOverlay,
          (isDisabled || isReadOnly) && styles.defaultCursor,
          options.triggerLabel === undefined && styles.placeholder,
          options.controlXstyle,
        ],
      )
        .attr("id", boxId)
        .attr("title", isDisabled ? disabledMessage : undefined)
        .children(
          options.startIcon !== undefined &&
            Icon(h, {
              icon: options.startIcon,
              size: "sm",
              color: "secondary",
            }),
          withStyleX(
            popover.trigger({
              element: member(
                h.button
                  .attr("id", id("trigger"))
                  .attr("aria-labelledby", `${id("label")} ${id("value")}`)
                  .attr(
                    "aria-describedby",
                    [describedBy, hint === undefined ? undefined : id("hint")]
                      .filter((part) => part !== undefined)
                      .join(" ") || undefined,
                  )
                  .attr(
                    "aria-busy",
                    options.isLoading === true ? "true" : undefined,
                  ),
              ),
              disabled: isDisabled,
            }),
            styles.trigger,
          ).children(
            withStyleX(elementOf(h, "span"), styles.value)
              .attr("id", id("value"))
              .children(
                options.triggerLabel ?? options.placeholder ?? "Select…",
              ),
          ),
          options.isLoading === true &&
            Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
          status !== undefined && isAttached
            ? withThemeProps(
                Icon(h, {
                  icon: status,
                  size: "sm",
                  color: status,
                  xstyle: styles.icon,
                }),
                "input-status-icon",
                { size: "sm", status },
              )
            : !isReadOnly &&
                withThemeProps(
                  Icon(h, {
                    icon: "chevronDown",
                    size: "sm",
                    color: "secondary",
                    xstyle: [
                      styles.icon,
                      styles.iconRotation,
                      popover.open && styles.iconOpen,
                    ],
                  }),
                  "complex-selector-indicator-icon",
                  { state: popover.open ? "expanded" : "collapsed" },
                ),
        );
      return [
        box,
        hint !== undefined &&
          withStyleX(elementOf(h, "span"), visuallyHiddenStyles.visuallyHidden)
            .attr("id", id("hint"))
            .children(hint),
        popupLayer(h, popover, options),
      ];
    },
  });
};

/**
 * A labelled field with Astryx's look whose popup holds the caller's
 * `content`. The caller's Model holds `props.open`, the value and any draft.
 */
export const ComplexSelector = <M, R = never>(
  h: Html.H<M>,
  options: ComplexSelectorOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const {
    disabled,
    invalid: _invalid,
    readOnly: _readOnly,
    ...props
  } = options.props;
  const { renderTrigger } = options;
  const boxId = h.id("complex-selector-box", options.key ?? options.label);
  return KitPopover.Popover(h, {
    key: options.key,
    props: {
      align: "start",
      sideOffset: 4,
      collisionPadding: LAYER_GUTTER,
      ...(renderTrigger === undefined && { anchor: boxId }),
      ...props,
    },
    onEmit: options.onEmit,
    view: (popover) =>
      renderTrigger === undefined
        ? field(h, popover, options, boxId)
        : withStyleX(elementOf(h, "div"), styles.bare).children(
            renderTrigger({
              open: popover.open,
              trigger:
                disabled === true
                  ? View.wrapPart(popover.trigger, (trigger) =>
                      popover.trigger({ ...trigger, disabled }),
                    )
                  : popover.trigger,
            }),
            popupLayer(h, popover, options),
          ),
  });
};
